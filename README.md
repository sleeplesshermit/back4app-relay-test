# ws-relay
A small WebSocket-to-TCP relay for development and testing.
- `GET /` health check ("ok")
- `WS /relay?host=<h>&port=<p>&key=<k>` pipes the WebSocket to host:port.
Set `RELAY_KEY` in the environment to require the key parameter.
