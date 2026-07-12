const base = `http://127.0.0.1:${process.env.PORT || 8765}`;

for (const path of ["/api/health", "/api/literatures"]) {
  const response = await fetch(`${base}${path}`);
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  const payload = await response.json();
  console.log(path, JSON.stringify(payload).slice(0, 300));
}
