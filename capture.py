"""Generate one ASL draft and two blind IRIS 5 readbacks for the offline viewer."""

import argparse
import base64
import getpass
import json
import re
import sys
import time
import uuid
from pathlib import Path
from urllib.parse import urlsplit

import requests

API = "https://api.sign-speak.com/v1/sign/"
DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
VENUES = [
    "Library",
    "Museum",
    "Community Center",
    "School",
    "Studio",
    "Park",
    "Gallery",
    "Gym",
]


def validate(notice):
    """Only the explicit script goes to the service. Other fields stay here."""
    event = notice["event"]
    if not (
        set(notice) == {"event", "script"}
        and set(event) == {"name", "day", "time", "place", "room"}
        and all(isinstance(v, str) for v in event.values())
        and 0 < len(event["name"].strip()) <= len(event["name"]) <= 80
        and not re.search(r"[\r\n]", event["name"])
        and event["day"] in DAYS
        and event["place"] in VENUES
        and re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", event["time"], re.ASCII)
        and re.fullmatch(r"[1-9][0-9]{0,3}", event["room"])
        and isinstance(notice["script"], str)
        and 0 < len(notice["script"].strip()) <= len(notice["script"]) <= 180
        and "s8k_" not in json.dumps(notice)
    ):
        raise ValueError("Check the input against example-notice.json.")


def request(session, path, payload=None):
    headers = {"Idempotency-Key": str(uuid.uuid4())} if payload else {}
    response = session.request(
        "POST" if payload else "GET",
        API + path,
        headers=headers,
        json=payload,
        allow_redirects=False,
        timeout=(15, 60),
    )
    if response.status_code not in (200, 202):
        raise RuntimeError(
            f"Sign-Speak returned HTTP {response.status_code}. Check access and credits."
        )
    return response.json()


def job(session, path, payload):
    state = request(session, path, payload)
    job_id = state["id"]
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", job_id):
        raise RuntimeError("Unexpected job reference.")
    for attempt in range(80):
        if state["status"] == "completed":
            return state
        if state["status"] not in ("in_progress", "queued"):
            raise RuntimeError("The service could not complete this job.")
        time.sleep(min(10, 2 + attempt // 3))
        state = request(session, path + "/" + job_id)
    raise RuntimeError("Polling stopped. Check job status before trying again.")


def download(link):
    """Use a separate unauthenticated connection to the generated video."""
    url = urlsplit(link)
    if not (
        url.scheme == "https"
        and url.hostname
        and url.port in (443, None)
        and not url.username
        and not url.password
        and url.hostname.endswith((".amazonaws.com", ".sign-speak.com"))
    ):
        raise RuntimeError(
            "Unexpected storage location. Check the current API documentation."
        )
    with requests.Session() as storage:
        storage.trust_env = False
        with storage.get(
            link, stream=True, timeout=(20, 90), allow_redirects=False
        ) as response:
            if response.status_code != 200:
                raise RuntimeError("Could not retrieve the generated video.")
            data = response.raw.read(11_000_001)
    if len(data) > 11_000_000 or data[4:8] != b"ftyp":
        raise RuntimeError("Expected an MP4 clip of at most 11 MB.")
    return base64.b64encode(data).decode("ascii")


def capture(key, notice):
    validate(notice)
    if not re.fullmatch(r"s8k_sk_[!-~]{12,240}", key):
        raise ValueError("Use a Sign-Speak secret key.")
    with requests.Session() as api:
        api.trust_env = False
        api.headers["Authorization"] = "Bearer " + key
        print("Creating the signing draft…", flush=True)
        generation = job(
            api,
            "generations",
            {
                "model": "slg.3.md",
                "input": {"text": notice["script"]},
                "avatar": "v2-subject-1",
                "size": "720p",
                "background": "solid",
                "background_color": "#D5E9E2",
            },
        )
        duration = float(generation["usage"]["input_seconds"])
        if not 0 < duration <= 90:
            raise RuntimeError("This reviewer supports short clips up to 90 seconds.")
        clip = download(generation["output"]["url"])
        readings = []
        for model in ("iris.5.glance", "iris.5.view"):
            print("Reading the clip with", model, flush=True)
            # Generation output IDs are not uploaded input IDs. Send the returned MP4 bytes.
            result = job(
                api,
                "translations",
                {
                    "model": model,
                    "input": {"data": clip, "mime_type": "video/mp4"},
                    "response_format": "json",
                },
            )
            readings.append(
                {
                    "model": model,
                    "text": result["text"],
                    "segments": [
                        {k: s[k] for k in ("start", "end", "text")}
                        for s in result["segments"]
                    ],
                }
            )
    return {
        **notice,
        "seconds": duration,
        "model": "slg.3.md",
        "mp4": clip,
        "readbacks": readings,
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("notice", type=Path)
    cli.add_argument("output", type=Path)
    args = cli.parse_args()
    if args.output.exists() or not args.output.parent.is_dir():
        cli.error("Choose a new output path in an existing directory.")
    if not sys.stdin.isatty():
        cli.error("Use an interactive terminal for private key input.")
    try:
        notice = json.loads(args.notice.read_text(encoding="utf-8"))
        validate(notice)
        print(
            "Uses API credits. Only proceed with permission to process this text and video."
        )
        key = getpass.getpass("Sign-Speak secret key (hidden) ").strip()
        result = capture(key, notice)
        content = json.dumps(result, ensure_ascii=False, indent=2)
        if key in content:
            raise RuntimeError("Refusing to save a credential.")
        with args.output.open("x", encoding="utf-8") as f:
            f.write(content)
    except requests.RequestException:
        cli.error("Network error. Check existing jobs before starting again.")
    except (KeyError, ValueError, TypeError, OSError):
        cli.error(
            "Invalid input, service response or output path. Check example-notice.json."
        )
    except RuntimeError as err:
        cli.error(str(err))
    print(
        "Open the resulting JSON in Room Four. It contains the video and both readings."
    )


if __name__ == "__main__":
    main()
