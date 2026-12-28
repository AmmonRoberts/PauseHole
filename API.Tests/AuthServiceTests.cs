using System.Net;
using System.Text;
using API.Models;
using API.Services;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;

namespace API.Tests;

[TestClass]
public sealed class AuthServiceTests
{
	private static readonly KeyValuePair<string, PiHoleConfig> PiHole = new("home", new PiHoleConfig
	{
		URL = "http://pihole.test",
		APIKey = "test-password"
	});

	[TestMethod]
	public async Task GetSessionAsync_ReturnsCachedSessionWithoutRequest()
	{
		using var cache = new MemoryCache(new MemoryCacheOptions());
		cache.Set(PiHole.Key, new CachedSession { SessionId = "cached", Expiry = DateTime.UtcNow.AddHours(1) });
		using var handler = new StubHandler((_, _) => throw new AssertFailedException("HTTP should not be called for a valid cached session."));
		using var client = new HttpClient(handler);
		var service = CreateService(cache, client);

		var result = await service.GetSessionAsync(PiHole, CancellationToken.None);

		Assert.AreEqual("cached", result);
		Assert.AreEqual(0, handler.RequestCount);
	}

	[TestMethod]
	public async Task GetSessionAsync_AuthenticatesAndCachesSession()
	{
		using var cache = new MemoryCache(new MemoryCacheOptions());
		string? requestBody = null;
		Uri? requestUri = null;
		HttpMethod? requestMethod = null;
		using var handler = new StubHandler(async (request, token) =>
		{
			requestUri = request.RequestUri;
			requestMethod = request.Method;
			requestBody = await request.Content!.ReadAsStringAsync(token);
			return JsonResponse("{\"session\":{\"sid\":\"new-session\",\"validity\":3600}}");
		});
		using var client = new HttpClient(handler);
		var service = CreateService(cache, client);

		var first = await service.GetSessionAsync(PiHole, CancellationToken.None);
		var second = await service.GetSessionAsync(PiHole, CancellationToken.None);

		Assert.AreEqual("new-session", first);
		Assert.AreEqual(first, second);
		Assert.AreEqual(1, handler.RequestCount);
		Assert.AreEqual(HttpMethod.Post, requestMethod);
		Assert.AreEqual("http://pihole.test/api/auth", requestUri?.ToString());
		using var json = System.Text.Json.JsonDocument.Parse(requestBody!);
		Assert.AreEqual("test-password", json.RootElement.GetProperty("password").GetString());
	}

	[TestMethod]
	public async Task GetSessionAsync_ReplacesExpiredSession()
	{
		using var cache = new MemoryCache(new MemoryCacheOptions());
		cache.Set(PiHole.Key, new CachedSession { SessionId = "expired", Expiry = DateTime.UtcNow.AddHours(-1) });
		using var handler = new StubHandler((_, _) => Task.FromResult(JsonResponse("{\"session\":{\"sid\":\"fresh\",\"validity\":3600}}")));
		using var client = new HttpClient(handler);
		var service = CreateService(cache, client);

		var result = await service.GetSessionAsync(PiHole, CancellationToken.None);

		Assert.AreEqual("fresh", result);
		Assert.AreEqual(1, handler.RequestCount);
		Assert.IsTrue(cache.TryGetValue(PiHole.Key, out CachedSession? cached));
		Assert.AreEqual("fresh", cached?.SessionId);
	}

	[TestMethod]
	public async Task GetSessionAsync_RejectsMissingSessionIdWithoutCaching()
	{
		using var cache = new MemoryCache(new MemoryCacheOptions());
		using var handler = new StubHandler((_, _) => Task.FromResult(JsonResponse("{\"session\":{\"sid\":\"\",\"validity\":3600}}")));
		using var client = new HttpClient(handler);
		var service = CreateService(cache, client);

		await Assert.ThrowsExactlyAsync<ArgumentException>(() => service.GetSessionAsync(PiHole, CancellationToken.None));

		Assert.IsFalse(cache.TryGetValue(PiHole.Key, out _));
		Assert.AreEqual(1, handler.RequestCount);
	}

	[TestMethod]
	public async Task GetSessionAsync_DoesNotReuseAnotherPiHolesSession()
	{
		using var cache = new MemoryCache(new MemoryCacheOptions());
		cache.Set("other", new CachedSession { SessionId = "other-session", Expiry = DateTime.UtcNow.AddHours(1) });
		using var handler = new StubHandler((_, _) => Task.FromResult(JsonResponse("{\"session\":{\"sid\":\"home-session\",\"validity\":3600}}")));
		using var client = new HttpClient(handler);
		var service = CreateService(cache, client);

		var result = await service.GetSessionAsync(PiHole, CancellationToken.None);

		Assert.AreEqual("home-session", result);
		Assert.AreEqual(1, handler.RequestCount);
		Assert.IsTrue(cache.TryGetValue("other", out CachedSession? other));
		Assert.AreEqual("other-session", other?.SessionId);
	}

	[TestMethod]
	public async Task GetSessionAsync_PropagatesHttpFailureWithoutCaching()
	{
		using var cache = new MemoryCache(new MemoryCacheOptions());
		using var handler = new StubHandler((_, _) => throw new HttpRequestException("offline"));
		using var client = new HttpClient(handler);
		var service = CreateService(cache, client);

		var exception = await Assert.ThrowsExactlyAsync<HttpRequestException>(() => service.GetSessionAsync(PiHole, CancellationToken.None));

		Assert.AreEqual("offline", exception.Message);
		Assert.IsFalse(cache.TryGetValue(PiHole.Key, out _));
	}

	private static AuthService CreateService(IMemoryCache cache, HttpClient client) =>
		new(NullLogger<AuthService>.Instance, new StubClientFactory(client), cache);

	private static HttpResponseMessage JsonResponse(string json) => new(HttpStatusCode.OK)
	{
		Content = new StringContent(json, Encoding.UTF8, "application/json")
	};

	private sealed class StubClientFactory(HttpClient client) : IHttpClientFactory
	{
		public HttpClient CreateClient(string name)
		{
			Assert.AreEqual("pausehole-backend", name);
			return client;
		}
	}

	private sealed class StubHandler(Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> send) : HttpMessageHandler
	{
		public int RequestCount { get; private set; }

		protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
		{
			RequestCount++;
			return send(request, cancellationToken);
		}
	}
}