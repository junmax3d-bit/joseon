// 자동 생성 (tools/make_rig_data.py) — GPT 부위 그림에서 맞춘 조각 자리와 관절
// rect·pivot: 부위 그림 px(1254 기준), at: 만들기 그림 px, sc: 조각 크기 배율, rot: 쉬는 자세 기울기(라디안)
export const RIG_DATA = {
 "hero": {
  "sheetFile": "hero-parts.png",
  "sheetSize": 1254,
  "ref": 1254,
  "height": 2.7,
  "footY": 0.8939,
  "order": [
   "armB_up",
   "armB_lo",
   "legB",
   "legF",
   "skirt",
   "torso",
   "sash",
   "head",
   "sword",
   "armF_up",
   "armF_lo"
  ],
  "parts": {
   "torso": {
    "rect": [
     559,
     166,
     223,
     277
    ],
    "pivot": [
     665,
     430
    ],
    "at": [
     612.4,
     749.3
    ],
    "sc": 0.8308,
    "rot": 0.0,
    "parent": null
   },
   "head": {
    "rect": [
     41,
     26,
     454,
     492
    ],
    "pivot": [
     250,
     440
    ],
    "at": [
     608.2,
     558.7
    ],
    "sc": 1.0458,
    "rot": 0.0,
    "parent": "torso"
   },
   "skirt": {
    "rect": [
     866,
     125,
     322,
     366
    ],
    "pivot": [
     1027,
     150
    ],
    "at": [
     623.0,
     705.3
    ],
    "sc": 0.9283,
    "rot": 0.0,
    "parent": "torso"
   },
   "sash": {
    "rect": [
     665,
     871,
     197,
     318
    ],
    "pivot": [
     763,
     880
    ],
    "at": [
     598.7,
     736.2
    ],
    "sc": 0.685,
    "rot": 0.0,
    "parent": "torso"
   },
   "armF_up": {
    "rect": [
     91,
     555,
     162,
     238
    ],
    "pivot": [
     200,
     590
    ],
    "at": [
     537.9,
     621.9
    ],
    "sc": 0.87,
    "rot": -0.1047,
    "parent": "torso"
   },
   "armF_lo": {
    "rect": [
     352,
     580,
     145,
     227
    ],
    "pivot": [
     448,
     605
    ],
    "at": [
     509.4,
     672.2
    ],
    "sc": 0.8425,
    "rot": -0.0349,
    "parent": "armF_up"
   },
   "sword": {
    "rect": [
     1067,
     660,
     93,
     531
    ],
    "pivot": [
     1113,
     725
    ],
    "at": [
     465.7,
     802.9
    ],
    "sc": 0.645,
    "rot": -0.1396,
    "parent": "armF_lo"
   },
   "armB_up": {
    "rect": [
     630,
     549,
     165,
     256
    ],
    "pivot": [
     690,
     585
    ],
    "at": [
     678.1,
     582.6
    ],
    "sc": 1.19,
    "rot": 0.1222,
    "parent": "torso"
   },
   "armB_lo": {
    "rect": [
     873,
     578,
     119,
     250
    ],
    "pivot": [
     935,
     603
    ],
    "at": [
     751.8,
     678.4
    ],
    "sc": 1.0558,
    "rot": 0.0175,
    "parent": "armB_up"
   },
   "legF": {
    "rect": [
     94,
     871,
     158,
     334
    ],
    "pivot": [
     190,
     900
    ],
    "at": [
     561.1,
     880.7
    ],
    "sc": 0.7792,
    "rot": -0.0175,
    "parent": null
   },
   "legB": {
    "rect": [
     399,
     874,
     126,
     333
    ],
    "pivot": [
     462,
     900
    ],
    "at": [
     710.5,
     831.7
    ],
    "sc": 0.9725,
    "rot": -0.0698,
    "parent": null
   }
  }
 },
 "zombie": {
  "sheetFile": "zombie-parts.png",
  "sheetSize": 1254,
  "ref": 1254,
  "height": 2.45,
  "footY": 0.9211,
  "order": [
   "legB",
   "legF",
   "rags",
   "torso",
   "armB",
   "head",
   "armF"
  ],
  "parts": {
   "torso": {
    "rect": [
     766,
     184,
     266,
     306
    ],
    "pivot": [
     900,
     470
    ],
    "at": [
     618.0,
     841.2
    ],
    "sc": 1.0167,
    "rot": 0.0,
    "parent": null
   },
   "head": {
    "rect": [
     145,
     21,
     486,
     482
    ],
    "pivot": [
     330,
     480
    ],
    "at": [
     577.3,
     564.0
    ],
    "sc": 1.0458,
    "rot": 0.0,
    "parent": "torso"
   },
   "rags": {
    "rect": [
     750,
     870,
     352,
     260
    ],
    "pivot": [
     926,
     885
    ],
    "at": [
     609.0,
     746.5
    ],
    "sc": 0.8217,
    "rot": 0.0,
    "parent": "torso"
   },
   "armF": {
    "rect": [
     211,
     531,
     328,
     270
    ],
    "pivot": [
     490,
     590
    ],
    "at": [
     545.4,
     621.4
    ],
    "sc": 0.8708,
    "rot": -0.0349,
    "parent": "torso"
   },
   "armB": {
    "rect": [
     721,
     534,
     256,
     253
    ],
    "pivot": [
     945,
     585
    ],
    "at": [
     799.7,
     628.6
    ],
    "sc": 0.87,
    "rot": 0.0698,
    "parent": "torso"
   },
   "legF": {
    "rect": [
     125,
     816,
     181,
     398
    ],
    "pivot": [
     215,
     845
    ],
    "at": [
     533.1,
     850.6
    ],
    "sc": 0.8317,
    "rot": -0.0175,
    "parent": null
   },
   "legB": {
    "rect": [
     454,
     816,
     172,
     399
    ],
    "pivot": [
     540,
     845
    ],
    "at": [
     673.4,
     847.1
    ],
    "sc": 0.8508,
    "rot": 0.0524,
    "parent": null
   }
  }
 }
};
