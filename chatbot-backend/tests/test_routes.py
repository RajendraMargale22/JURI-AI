from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from middlewares.auth import Identity, require_user


class ChatAccessTests(TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.identity = Identity("test-user", "user", False, True, 10)

    def tearDown(self):
        app.dependency_overrides.clear()

    def sign_in(self):
        app.dependency_overrides[require_user] = lambda: self.identity

    def test_sessions_are_required(self):
        self.assertEqual(self.client.get("/history/test-user").status_code, 401)
        self.assertEqual(self.client.post("/ask/", data={"question": "A sample question"}).status_code, 401)

    def test_history_is_scoped_to_verified_identity(self):
        self.sign_in()
        with patch("routes.ask_questions.get_user_query_history", return_value=[]) as lookup:
            self.assertEqual(self.client.get("/history/another-user").status_code, 404)
            lookup.assert_not_called()
            self.assertEqual(self.client.get("/history/test-user").status_code, 200)
            lookup.assert_called_once_with("test-user", 10)

    def test_regular_users_cannot_publish_or_view_global_analytics(self):
        self.sign_in()
        upload = self.client.post("/upload/", files={"files": ("sample.txt", b"A sample.", "text/plain")})
        self.assertEqual(upload.status_code, 403)
        self.assertEqual(self.client.get("/analytics/").status_code, 403)

    def test_attachment_is_passed_to_model_and_not_stored_as_a_source_snippet(self):
        self.sign_in()
        with (patch("routes.ask_questions._reserve_quota", return_value=True),
              patch("routes.ask_questions._answer_question", return_value=(
                  "Example answer [1]", [{"id": 1, "source": "Your attachment", "snippet": "Private contract"}], None
              )) as answer,
              patch("routes.ask_questions.store_legal_query", return_value="test-query") as store):
            response = self.client.post("/ask/", data={"question": "What is the payment term?"},
                                        files={"file": ("sample.txt", b"Payment within 30 days.", "text/plain")})
            self.assertEqual(response.status_code, 200)
            answer.assert_called_once_with("What is the payment term?", "Payment within 30 days.")
            self.assertEqual(store.call_args.kwargs["sources"], [{"id": 1, "source": "Your attachment"}])
