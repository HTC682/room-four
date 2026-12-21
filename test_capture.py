"""Run offline with python -m unittest. No credentials or calls to Sign-Speak."""

import io
import json
import unittest
from pathlib import Path
from unittest.mock import patch

import capture


class CaptureTests(unittest.TestCase):
    def setUp(self):
        self.notice = json.loads(
            Path(__file__).with_name("example-notice.json").read_text()
        )

    @patch("capture.job")
    @patch("capture.download", return_value="encoded-video")
    def test_readers_get_only_mp4_and_export_omits_private_fields(self, download, job):
        private_ref = "temporary-service-reference"
        text = "Saturday at 2 PM."
        generation = {
            "usage": {"input_seconds": 4.0},
            "output": {"url": "https://example.org/temporary"},
        }
        reading = {
            "id": private_ref,
            "text": text,
            "segments": [
                {"start": 0.2, "end": 2.1, "text": text, "other": private_ref}
            ],
        }
        job.side_effect = [generation, reading, reading]
        dummy = "s8k_sk_" + "x" * 16
        record = capture.capture(dummy, self.notice)
        calls = job.call_args_list
        self.assertEqual(calls[0].args[1], "generations")
        self.assertEqual(calls[0].args[2]["input"], {"text": self.notice["script"]})
        download.assert_called_once_with(generation["output"]["url"])
        self.assertEqual(len(calls), 3)
        for call, model in zip(calls[1:], ["iris.5.glance", "iris.5.view"]):
            self.assertEqual(call.args[1], "translations")
            self.assertEqual(
                call.args[2],
                {
                    "model": model,
                    "response_format": "json",
                    "input": {"data": "encoded-video", "mime_type": "video/mp4"},
                },
            )
        result = json.dumps(record)
        for forbidden in [private_ref, dummy, "https://"]:
            self.assertNotIn(forbidden, result)
        self.assertEqual(record["readbacks"][1]["segments"][0]["text"], text)

    @patch("capture.requests.Session")
    def test_rejects_invalid_notice_before_network(self, session):
        for change in [
            {"time": "33:15"},
            {"room": "-1"},
            {"name": ""},
            {"place": "Other"},
        ]:
            with self.assertRaises(ValueError):
                capture.capture(
                    "s8k_sk_" + "x" * 16,
                    {**self.notice, "event": {**self.notice["event"], **change}},
                )
        for bad in [{"script": " "}, {"script": "a" * 181}, {"unrelated": True}]:
            with self.assertRaises(ValueError):
                capture.validate({**self.notice, **bad})
        session.assert_not_called()

    @patch("capture.requests.Session")
    def test_video_uses_separate_session_and_checks_type(self, session):
        for url in [
            "file:///clip",
            "https://example.org/test.mp4",
            "http://cdn.sign-speak.com/video",
        ]:
            with self.assertRaises(RuntimeError):
                capture.download(url)
        session.assert_not_called()
        storage = session.return_value.__enter__.return_value
        response = storage.get.return_value.__enter__.return_value
        response.status_code = 200
        response.raw = io.BytesIO(b"<html>no video</html>")
        with self.assertRaises(RuntimeError):
            capture.download("https://cdn.sign-speak.com/video")
        self.assertIs(storage.trust_env, False)
        self.assertIs(storage.get.call_args.kwargs["allow_redirects"], False)

    @patch("capture.time.sleep")
    @patch("capture.request")
    def test_poll_uses_get_after_one_post_and_stops_on_failure(self, request, sleep):
        request.side_effect = [
            {"id": "abc", "status": "queued"},
            {"id": "abc", "status": "completed"},
        ]
        self.assertEqual(
            capture.job(None, "translations", {"input": "clip"})["status"], "completed"
        )
        self.assertEqual(request.call_args.args, (None, "translations/abc"))
        sleep.assert_called_once()
        request.side_effect = [{"id": "abc", "status": "failed"}]
        with self.assertRaises(RuntimeError):
            capture.job(None, "translations", {"input": "clip"})
