const examples = [
  {
    "event": {
      "name": "Book club",
      "day": "Friday",
      "time": "18:00",
      "place": "Library",
      "room": "4"
    },
    "draft": 1,
    "script": "Book club has moved. We will meet on Friday at six in the evening. Come to the library, room four.",
    "model": "slg.3.md",
    "avatar": "v2-subject-1",
    "seconds": 7.1,
    "file": "club.mp4",
    "sha256": "8c85fa97a50f28e303526a958895f604a3e42a5a985cdcd1edbaafc8ee340070",
    "readbacks": [
      {
        "model": "iris.5.glance",
        "text": "The book club has moved. We will meet on Monday at 6 in the evening. Come to the library room.",
        "usage": {
          "input_seconds": 7.1
        },
        "segments": [
          {
            "start": 0.3,
            "end": 2.0,
            "text": "The book club has moved."
          },
          {
            "start": 2.3,
            "end": 5.2,
            "text": "We will meet on Monday at 6 in the evening."
          },
          {
            "start": 5.5,
            "end": 6.933,
            "text": "Come to the library room."
          }
        ]
      },
      {
        "model": "iris.5.view",
        "text": "The book club has moved! We will meet on Monday at 6 in the evening in the library room.",
        "usage": {
          "input_seconds": 7.1
        },
        "segments": [
          {
            "start": 0.3,
            "end": 2.0,
            "text": "The book club has moved!"
          },
          {
            "start": 2.167,
            "end": 6.933,
            "text": "We will meet on Monday at 6 in the evening in the library room."
          }
        ]
      }
    ]
  },
  {
    "event": {
      "name": "Book club",
      "day": "Friday",
      "time": "18:00",
      "place": "Library",
      "room": "4"
    },
    "draft": 2,
    "script": "The book club meets on Friday. The time is 6 PM. We meet at the library in room number 4.",
    "model": "slg.3.md",
    "avatar": "v2-subject-1",
    "seconds": 5.6,
    "file": "revised.mp4",
    "sha256": "f3f01d1cd35b1d2199b30513b454ad89e4ad797c38ece2954c7dc6e27ad0fe29",
    "readbacks": [
      {
        "model": "iris.5.glance",
        "text": "The book club meets on Mondays at 6 p.m. We meet in the library in room 4.",
        "usage": {
          "input_seconds": 5.6
        },
        "segments": [
          {
            "start": 0.0,
            "end": 5.6,
            "text": "The book club meets on Mondays at 6 p.m. We meet in the library in room 4."
          }
        ]
      },
      {
        "model": "iris.5.view",
        "text": "The book club meets on Mondays at 6 p.m. We meet in the library in Room 4.",
        "usage": {
          "input_seconds": 5.6
        },
        "segments": [
          {
            "start": 0.0,
            "end": 5.6,
            "text": "The book club meets on Mondays at 6 p.m. We meet in the library in Room 4."
          }
        ]
      }
    ]
  },
  {
    "event": {
      "name": "Book club",
      "day": "Friday",
      "time": "18:00",
      "place": "Library",
      "room": "4"
    },
    "draft": 3,
    "script": "On Friday, the library will host book club. Please meet in room 4 at 6 PM.",
    "model": "slg.3.md",
    "avatar": "v2-subject-1",
    "seconds": 5.35,
    "file": "concise.mp4",
    "sha256": "2af17adc130ba9eb98393b06a3d52af64ba31ebbe36f400f745d27bd95f632c1",
    "readbacks": [
      {
        "model": "iris.5.glance",
        "text": "On Saturday, the library will host a book club. Please meet in Room 4 at 6 PM.",
        "usage": {
          "input_seconds": 5.367
        },
        "segments": [
          {
            "start": 0.3,
            "end": 2.8,
            "text": "On Saturday, the library will host a book club."
          },
          {
            "start": 3.1,
            "end": 5.2,
            "text": "Please meet in Room 4 at 6 PM."
          }
        ]
      },
      {
        "model": "iris.5.view",
        "text": "On Saturday, the library will host a book club. Please meet in Room 4 at 6 PM.",
        "usage": {
          "input_seconds": 5.367
        },
        "segments": [
          {
            "start": 0.3,
            "end": 2.8,
            "text": "On Saturday, the library will host a book club."
          },
          {
            "start": 3.1,
            "end": 5.2,
            "text": "Please meet in Room 4 at 6 PM."
          }
        ]
      }
    ]
  },
  {
    "event": {
      "name": "Art class",
      "day": "Saturday",
      "time": "14:00",
      "place": "Library",
      "room": "3"
    },
    "draft": 1,
    "script": "Our art class is this Saturday at 2 PM. Meet us at the library in room number 3.",
    "model": "slg.3.md",
    "avatar": "v2-subject-1",
    "seconds": 5.175,
    "file": "art.mp4",
    "sha256": "fad03aecf104b45b796f2bfe3ca3da0d5a46f20814fc7d89ddc59344dc050ed6",
    "readbacks": [
      {
        "model": "iris.5.glance",
        "text": "Our art class is this Saturday at 2:00 p.m. Meet us at the library in room 3.",
        "usage": {
          "input_seconds": 5.2
        },
        "segments": [
          {
            "start": 0.0,
            "end": 5.2,
            "text": "Our art class is this Saturday at 2:00 p.m. Meet us at the library in room 3."
          }
        ]
      },
      {
        "model": "iris.5.view",
        "text": "Our art class is this Saturday at 2:00 p.m. Meet us at the library in room 3.",
        "usage": {
          "input_seconds": 5.2
        },
        "segments": [
          {
            "start": 0.0,
            "end": 5.2,
            "text": "Our art class is this Saturday at 2:00 p.m. Meet us at the library in room 3."
          }
        ]
      }
    ]
  }
];
