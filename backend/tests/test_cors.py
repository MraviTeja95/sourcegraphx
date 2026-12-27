import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

# No real graph database credentials or connection are needed for CORS tests.
with patch.dict(os.environ, {
    "COGNODB_URI": "bolt://localhost:7687",
    "COGNODB_USERNAME": "test-user",
    "COGNODB_PASSWORD": "test-only",
    "FRONTEND_URL": "https://custom.example.com/",
}):
    from app.main import app


class CorsTest(unittest.TestCase):
    def test_production_origin_is_retained_with_custom_configuration(self):
        client = TestClient(app)
        for origin in (
            "https://frontend-orcin-nu-85.vercel.app",
            "https://custom.example.com",
            "http://localhost:3000",
        ):
            with self.subTest(origin=origin):
                get = client.get("/health", headers={"Origin": origin})
                self.assertEqual(get.status_code, 200)
                self.assertEqual(get.headers["access-control-allow-origin"], origin)
                preflight = client.options("/api/projects", headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "GET",
                })
                self.assertEqual(preflight.status_code, 200)
                self.assertEqual(preflight.headers["access-control-allow-origin"], origin)

    def test_unlisted_origin_is_not_allowed(self):
        client = TestClient(app)
        response = client.options("/api/projects", headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "GET",
        })
        self.assertEqual(response.status_code, 400)
        self.assertNotIn("access-control-allow-origin", response.headers)


if __name__ == "__main__":
    unittest.main()
