"""Test-only synchronous ASGI client built on the supported httpx API."""

import anyio
import httpx


class _SyncASGITransport(httpx.BaseTransport):
    """Adapt httpx's async ASGI transport to the synchronous test API."""

    def __init__(self, app) -> None:
        self._transport = httpx.ASGITransport(app=app)

    def handle_request(self, request):
        async def send_request():
            response = await self._transport.handle_async_request(request)
            content = await response.aread()
            return httpx.Response(
                response.status_code,
                headers=response.headers,
                content=content,
                extensions=response.extensions,
                request=request,
            )

        return anyio.run(send_request)

    def close(self) -> None:
        anyio.run(self._transport.aclose)


class TestClient(httpx.Client):
    """Keep the existing synchronous test API without Starlette's deprecated shim."""

    __test__ = False

    def __init__(self, app, **kwargs) -> None:
        kwargs.setdefault("base_url", "http://testserver")
        kwargs.setdefault("transport", _SyncASGITransport(app))
        super().__init__(**kwargs)
