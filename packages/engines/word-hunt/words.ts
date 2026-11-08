import type { GridPos } from './types';

export type WordHuntDifficulty = 'easy' | 'medium' | 'hard';

export interface WordPlacement {
  word: string;
  start: GridPos;
  direction: { dr: number; dc: number };
}

export interface WordHuntPuzzle {
  id: string;
  theme: string;
  difficulty: WordHuntDifficulty;
  rows: number;
  cols: number;
  grid: string[][];
  targets: string[]; // 10 target words
  placements: WordPlacement[];
}

export const PUZZLE_SETS: WordHuntPuzzle[] = [
  {
    "id": "easy-nigerian-places",
    "theme": "Nigerian Places & Cities",
    "difficulty": "easy",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "E",
        "N",
        "U",
        "G",
        "U",
        "W",
        "A",
        "R",
        "R",
        "I"
      ],
      [
        "S",
        "U",
        "K",
        "L",
        "S",
        "P",
        "E",
        "I",
        "Y",
        "M"
      ],
      [
        "K",
        "Y",
        "A",
        "I",
        "R",
        "E",
        "J",
        "O",
        "S",
        "S"
      ],
      [
        "G",
        "O",
        "N",
        "H",
        "R",
        "K",
        "F",
        "I",
        "F",
        "E"
      ],
      [
        "R",
        "P",
        "O",
        "I",
        "S",
        "J",
        "K",
        "R",
        "H",
        "T"
      ],
      [
        "K",
        "S",
        "M",
        "M",
        "X",
        "U",
        "U",
        "L",
        "Y",
        "T"
      ],
      [
        "V",
        "Q",
        "K",
        "F",
        "R",
        "V",
        "A",
        "Q",
        "O",
        "W"
      ],
      [
        "E",
        "K",
        "O",
        "B",
        "E",
        "N",
        "I",
        "N",
        "L",
        "N"
      ],
      [
        "F",
        "Z",
        "A",
        "R",
        "I",
        "A",
        "F",
        "C",
        "A",
        "T"
      ],
      [
        "C",
        "H",
        "Q",
        "R",
        "M",
        "C",
        "H",
        "W",
        "T",
        "I"
      ]
    ],
    "targets": [
      "KANO",
      "JOS",
      "UYO",
      "ENUGU",
      "IFE",
      "EKO",
      "WARRI",
      "YOLA",
      "ZARIA",
      "BENIN"
    ],
    "placements": [
      {
        "word": "KANO",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "JOS",
        "start": {
          "r": 2,
          "c": 6
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "UYO",
        "start": {
          "r": 1,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "ENUGU",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "IFE",
        "start": {
          "r": 3,
          "c": 7
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "EKO",
        "start": {
          "r": 7,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "WARRI",
        "start": {
          "r": 0,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "YOLA",
        "start": {
          "r": 5,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "ZARIA",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BENIN",
        "start": {
          "r": 7,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "easy-nigerian-food",
    "theme": "Nigerian Delicacies",
    "difficulty": "easy",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "A",
        "K",
        "A",
        "R",
        "A",
        "S",
        "K",
        "L",
        "F",
        "S"
      ],
      [
        "M",
        "P",
        "E",
        "I",
        "Y",
        "M",
        "O",
        "K",
        "U",
        "I"
      ],
      [
        "A",
        "R",
        "D",
        "E",
        "S",
        "G",
        "K",
        "H",
        "F",
        "R"
      ],
      [
        "L",
        "K",
        "O",
        "S",
        "O",
        "B",
        "O",
        "F",
        "U",
        "R"
      ],
      [
        "A",
        "P",
        "D",
        "I",
        "S",
        "J",
        "L",
        "R",
        "H",
        "T"
      ],
      [
        "K",
        "S",
        "O",
        "M",
        "M",
        "X",
        "U",
        "U",
        "B",
        "L"
      ],
      [
        "T",
        "V",
        "Q",
        "K",
        "F",
        "R",
        "V",
        "A",
        "O",
        "Q"
      ],
      [
        "W",
        "E",
        "N",
        "F",
        "S",
        "U",
        "Y",
        "A",
        "L",
        "F"
      ],
      [
        "C",
        "W",
        "E",
        "G",
        "U",
        "S",
        "I",
        "T",
        "E",
        "C"
      ],
      [
        "H",
        "A",
        "Q",
        "R",
        "M",
        "C",
        "H",
        "W",
        "T",
        "I"
      ]
    ],
    "targets": [
      "SUYA",
      "EWA",
      "AKARA",
      "AMALA",
      "FUFU",
      "BOLE",
      "DODO",
      "KOKO",
      "SOBO",
      "EGUSI"
    ],
    "placements": [
      {
        "word": "SUYA",
        "start": {
          "r": 7,
          "c": 4
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "EWA",
        "start": {
          "r": 7,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "AKARA",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "AMALA",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "FUFU",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "BOLE",
        "start": {
          "r": 5,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "DODO",
        "start": {
          "r": 2,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "KOKO",
        "start": {
          "r": 0,
          "c": 6
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "SOBO",
        "start": {
          "r": 3,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "EGUSI",
        "start": {
          "r": 8,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "easy-nature-birds",
    "theme": "Nature & Birds",
    "difficulty": "easy",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "E",
        "A",
        "G",
        "L",
        "E",
        "R",
        "O",
        "B",
        "I",
        "N"
      ],
      [
        "S",
        "D",
        "S",
        "L",
        "S",
        "P",
        "E",
        "I",
        "Y",
        "M"
      ],
      [
        "K",
        "U",
        "W",
        "I",
        "C",
        "R",
        "O",
        "W",
        "R",
        "E"
      ],
      [
        "S",
        "C",
        "A",
        "G",
        "H",
        "R",
        "L",
        "K",
        "F",
        "R"
      ],
      [
        "P",
        "K",
        "N",
        "I",
        "S",
        "J",
        "A",
        "K",
        "R",
        "H"
      ],
      [
        "T",
        "K",
        "S",
        "M",
        "M",
        "X",
        "R",
        "U",
        "U",
        "L"
      ],
      [
        "W",
        "R",
        "E",
        "N",
        "T",
        "V",
        "K",
        "Q",
        "K",
        "F"
      ],
      [
        "R",
        "V",
        "A",
        "Q",
        "W",
        "D",
        "O",
        "V",
        "E",
        "N"
      ],
      [
        "F",
        "H",
        "A",
        "W",
        "K",
        "F",
        "O",
        "W",
        "L",
        "C"
      ],
      [
        "T",
        "C",
        "H",
        "Q",
        "R",
        "M",
        "C",
        "H",
        "W",
        "T"
      ]
    ],
    "targets": [
      "EAGLE",
      "ROBIN",
      "HAWK",
      "DOVE",
      "SWAN",
      "OWL",
      "WREN",
      "CROW",
      "DUCK",
      "LARK"
    ],
    "placements": [
      {
        "word": "EAGLE",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "ROBIN",
        "start": {
          "r": 0,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "HAWK",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "DOVE",
        "start": {
          "r": 7,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "SWAN",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "OWL",
        "start": {
          "r": 8,
          "c": 6
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "WREN",
        "start": {
          "r": 6,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CROW",
        "start": {
          "r": 2,
          "c": 4
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "DUCK",
        "start": {
          "r": 1,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "LARK",
        "start": {
          "r": 3,
          "c": 6
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "easy-solar-system",
    "theme": "Solar System & Space",
    "difficulty": "easy",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "V",
        "E",
        "N",
        "U",
        "S",
        "T",
        "I",
        "T",
        "A",
        "N"
      ],
      [
        "S",
        "M",
        "C",
        "O",
        "M",
        "E",
        "T",
        "L",
        "S",
        "P"
      ],
      [
        "E",
        "O",
        "I",
        "Y",
        "M",
        "S",
        "O",
        "L",
        "A",
        "R"
      ],
      [
        "K",
        "O",
        "I",
        "R",
        "E",
        "S",
        "G",
        "H",
        "R",
        "M"
      ],
      [
        "K",
        "N",
        "F",
        "R",
        "P",
        "I",
        "S",
        "J",
        "K",
        "A"
      ],
      [
        "R",
        "H",
        "T",
        "K",
        "O",
        "R",
        "B",
        "I",
        "T",
        "R"
      ],
      [
        "S",
        "M",
        "M",
        "X",
        "U",
        "U",
        "L",
        "T",
        "V",
        "S"
      ],
      [
        "Q",
        "K",
        "F",
        "P",
        "L",
        "U",
        "T",
        "O",
        "R",
        "V"
      ],
      [
        "A",
        "E",
        "A",
        "R",
        "T",
        "H",
        "Q",
        "W",
        "N",
        "F"
      ],
      [
        "S",
        "T",
        "A",
        "R",
        "F",
        "C",
        "T",
        "C",
        "H",
        "Q"
      ]
    ],
    "targets": [
      "MOON",
      "MARS",
      "VENUS",
      "TITAN",
      "EARTH",
      "PLUTO",
      "COMET",
      "ORBIT",
      "STAR",
      "SOLAR"
    ],
    "placements": [
      {
        "word": "MOON",
        "start": {
          "r": 1,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "MARS",
        "start": {
          "r": 3,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "VENUS",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "TITAN",
        "start": {
          "r": 0,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "EARTH",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "PLUTO",
        "start": {
          "r": 7,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "COMET",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "ORBIT",
        "start": {
          "r": 5,
          "c": 4
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "STAR",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "SOLAR",
        "start": {
          "r": 2,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "easy-farm-animals",
    "theme": "Farm & Animals",
    "difficulty": "easy",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "H",
        "O",
        "R",
        "S",
        "E",
        "S",
        "L",
        "L",
        "C",
        "S"
      ],
      [
        "P",
        "E",
        "I",
        "H",
        "Y",
        "M",
        "K",
        "A",
        "O",
        "I"
      ],
      [
        "R",
        "B",
        "E",
        "E",
        "S",
        "G",
        "H",
        "M",
        "W",
        "R"
      ],
      [
        "K",
        "U",
        "F",
        "E",
        "H",
        "R",
        "P",
        "B",
        "I",
        "S"
      ],
      [
        "J",
        "L",
        "K",
        "P",
        "E",
        "R",
        "H",
        "T",
        "K",
        "S"
      ],
      [
        "M",
        "L",
        "M",
        "X",
        "N",
        "U",
        "U",
        "L",
        "T",
        "V"
      ],
      [
        "Q",
        "B",
        "A",
        "R",
        "N",
        "K",
        "F",
        "R",
        "V",
        "A"
      ],
      [
        "Q",
        "W",
        "N",
        "F",
        "F",
        "G",
        "O",
        "A",
        "T",
        "P"
      ],
      [
        "C",
        "T",
        "C",
        "C",
        "H",
        "I",
        "C",
        "K",
        "H",
        "I"
      ],
      [
        "Q",
        "R",
        "M",
        "C",
        "H",
        "W",
        "T",
        "I",
        "D",
        "G"
      ]
    ],
    "targets": [
      "HORSE",
      "SHEEP",
      "GOAT",
      "COW",
      "LAMB",
      "HEN",
      "PIG",
      "CHICK",
      "BARN",
      "BULL"
    ],
    "placements": [
      {
        "word": "HORSE",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "SHEEP",
        "start": {
          "r": 0,
          "c": 3
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "GOAT",
        "start": {
          "r": 7,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "COW",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "LAMB",
        "start": {
          "r": 0,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "HEN",
        "start": {
          "r": 3,
          "c": 4
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "PIG",
        "start": {
          "r": 7,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "CHICK",
        "start": {
          "r": 8,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BARN",
        "start": {
          "r": 6,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BULL",
        "start": {
          "r": 2,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "easy-sports-gear",
    "theme": "Sports & Gear",
    "difficulty": "easy",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "G",
        "L",
        "O",
        "V",
        "E",
        "T",
        "R",
        "A",
        "C",
        "K"
      ],
      [
        "S",
        "G",
        "B",
        "L",
        "S",
        "P",
        "E",
        "I",
        "Y",
        "M"
      ],
      [
        "K",
        "O",
        "A",
        "R",
        "I",
        "R",
        "E",
        "S",
        "G",
        "H"
      ],
      [
        "R",
        "A",
        "L",
        "I",
        "K",
        "B",
        "A",
        "T",
        "F",
        "R"
      ],
      [
        "P",
        "L",
        "L",
        "N",
        "I",
        "S",
        "J",
        "K",
        "R",
        "H"
      ],
      [
        "T",
        "K",
        "S",
        "G",
        "M",
        "M",
        "X",
        "U",
        "U",
        "B"
      ],
      [
        "L",
        "T",
        "V",
        "Q",
        "K",
        "F",
        "R",
        "V",
        "B",
        "O"
      ],
      [
        "Q",
        "W",
        "N",
        "C",
        "L",
        "E",
        "A",
        "T",
        "N",
        "O"
      ],
      [
        "F",
        "C",
        "O",
        "U",
        "R",
        "T",
        "F",
        "C",
        "E",
        "T"
      ],
      [
        "T",
        "C",
        "H",
        "Q",
        "R",
        "M",
        "C",
        "H",
        "T",
        "W"
      ]
    ],
    "targets": [
      "BALL",
      "BOOT",
      "BAT",
      "RING",
      "GLOVE",
      "NET",
      "TRACK",
      "GOAL",
      "COURT",
      "CLEAT"
    ],
    "placements": [
      {
        "word": "BALL",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "BOOT",
        "start": {
          "r": 5,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "BAT",
        "start": {
          "r": 3,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "RING",
        "start": {
          "r": 2,
          "c": 3
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "GLOVE",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "NET",
        "start": {
          "r": 7,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "TRACK",
        "start": {
          "r": 0,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "GOAL",
        "start": {
          "r": 1,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "COURT",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CLEAT",
        "start": {
          "r": 7,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "med-african-wildlife",
    "theme": "African Wildlife",
    "difficulty": "medium",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "C",
        "H",
        "E",
        "E",
        "T",
        "A",
        "H",
        "G",
        "H",
        "S"
      ],
      [
        "B",
        "A",
        "B",
        "O",
        "O",
        "N",
        "L",
        "I",
        "Y",
        "S"
      ],
      [
        "P",
        "E",
        "Z",
        "E",
        "B",
        "R",
        "A",
        "R",
        "E",
        "I"
      ],
      [
        "Y",
        "R",
        "H",
        "I",
        "N",
        "O",
        "O",
        "A",
        "N",
        "M"
      ],
      [
        "K",
        "I",
        "R",
        "E",
        "S",
        "L",
        "G",
        "F",
        "A",
        "H"
      ],
      [
        "R",
        "K",
        "F",
        "R",
        "A",
        "P",
        "I",
        "F",
        "S",
        "J"
      ],
      [
        "K",
        "R",
        "H",
        "F",
        "T",
        "K",
        "S",
        "E",
        "M",
        "M"
      ],
      [
        "X",
        "U",
        "F",
        "M",
        "O",
        "N",
        "K",
        "E",
        "Y",
        "U"
      ],
      [
        "L",
        "U",
        "L",
        "E",
        "O",
        "P",
        "A",
        "R",
        "D",
        "T"
      ],
      [
        "B",
        "V",
        "L",
        "I",
        "O",
        "N",
        "Q",
        "K",
        "F",
        "R"
      ]
    ],
    "targets": [
      "CHEETAH",
      "GIRAFFE",
      "ZEBRA",
      "LION",
      "BABOON",
      "LEOPARD",
      "HYENA",
      "RHINO",
      "BUFFALO",
      "MONKEY"
    ],
    "placements": [
      {
        "word": "CHEETAH",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "GIRAFFE",
        "start": {
          "r": 0,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "ZEBRA",
        "start": {
          "r": 2,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "LION",
        "start": {
          "r": 9,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BABOON",
        "start": {
          "r": 1,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "LEOPARD",
        "start": {
          "r": 8,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "HYENA",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "RHINO",
        "start": {
          "r": 3,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BUFFALO",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "MONKEY",
        "start": {
          "r": 7,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "med-musical-grooves",
    "theme": "Music & Rhythm",
    "difficulty": "medium",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "R",
        "H",
        "Y",
        "T",
        "H",
        "M",
        "G",
        "T",
        "S",
        "L"
      ],
      [
        "D",
        "S",
        "P",
        "E",
        "I",
        "Y",
        "U",
        "E",
        "M",
        "K"
      ],
      [
        "B",
        "R",
        "I",
        "R",
        "E",
        "S",
        "I",
        "M",
        "G",
        "H"
      ],
      [
        "O",
        "R",
        "U",
        "K",
        "F",
        "R",
        "T",
        "P",
        "P",
        "E"
      ],
      [
        "N",
        "I",
        "C",
        "M",
        "S",
        "J",
        "A",
        "O",
        "L",
        "K"
      ],
      [
        "G",
        "R",
        "H",
        "H",
        "S",
        "T",
        "R",
        "D",
        "K",
        "S"
      ],
      [
        "O",
        "C",
        "O",
        "N",
        "G",
        "A",
        "D",
        "M",
        "M",
        "X"
      ],
      [
        "U",
        "U",
        "R",
        "L",
        "T",
        "I",
        "V",
        "Q",
        "K",
        "F"
      ],
      [
        "R",
        "V",
        "D",
        "A",
        "F",
        "B",
        "R",
        "A",
        "S",
        "S"
      ],
      [
        "Q",
        "M",
        "E",
        "L",
        "O",
        "D",
        "Y",
        "W",
        "N",
        "F"
      ]
    ],
    "targets": [
      "DRUMS",
      "RHYTHM",
      "CONGA",
      "BONGO",
      "GUITAR",
      "TEMPO",
      "FIDDLE",
      "CHORD",
      "MELODY",
      "BRASS"
    ],
    "placements": [
      {
        "word": "DRUMS",
        "start": {
          "r": 1,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 1
        }
      },
      {
        "word": "RHYTHM",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CONGA",
        "start": {
          "r": 6,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BONGO",
        "start": {
          "r": 2,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "GUITAR",
        "start": {
          "r": 0,
          "c": 6
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "TEMPO",
        "start": {
          "r": 0,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "FIDDLE",
        "start": {
          "r": 8,
          "c": 4
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "CHORD",
        "start": {
          "r": 4,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "MELODY",
        "start": {
          "r": 9,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "BRASS",
        "start": {
          "r": 8,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "med-science-lab",
    "theme": "Science & Chemistry",
    "difficulty": "medium",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "N",
        "E",
        "U",
        "T",
        "R",
        "O",
        "N",
        "K",
        "S",
        "O"
      ],
      [
        "X",
        "U",
        "U",
        "T",
        "L",
        "P",
        "L",
        "O",
        "H",
        "X"
      ],
      [
        "M",
        "G",
        "T",
        "O",
        "A",
        "T",
        "X",
        "A",
        "O",
        "Y"
      ],
      [
        "N",
        "A",
        "J",
        "R",
        "S",
        "I",
        "W",
        "P",
        "F",
        "G"
      ],
      [
        "T",
        "H",
        "G",
        "W",
        "E",
        "C",
        "U",
        "R",
        "K",
        "E"
      ],
      [
        "Y",
        "R",
        "H",
        "N",
        "R",
        "S",
        "O",
        "I",
        "A",
        "N"
      ],
      [
        "F",
        "O",
        "P",
        "H",
        "E",
        "L",
        "Z",
        "S",
        "T",
        "E"
      ],
      [
        "Z",
        "W",
        "S",
        "D",
        "A",
        "T",
        "P",
        "M",
        "O",
        "R"
      ],
      [
        "T",
        "C",
        "A",
        "R",
        "B",
        "O",
        "N",
        "A",
        "M",
        "G"
      ],
      [
        "P",
        "R",
        "O",
        "T",
        "O",
        "N",
        "W",
        "N",
        "K",
        "Y"
      ]
    ],
    "targets": [
      "ATOM",
      "LASER",
      "OPTICS",
      "PROTON",
      "NEUTRON",
      "CARBON",
      "OXYGEN",
      "MAGNET",
      "PRISM",
      "ENERGY"
    ],
    "placements": [
      {
        "word": "ATOM",
        "start": {
          "r": 5,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "LASER",
        "start": {
          "r": 1,
          "c": 4
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "OPTICS",
        "start": {
          "r": 0,
          "c": 5
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "PROTON",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "NEUTRON",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CARBON",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "OXYGEN",
        "start": {
          "r": 0,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "MAGNET",
        "start": {
          "r": 2,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 1
        }
      },
      {
        "word": "PRISM",
        "start": {
          "r": 3,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "ENERGY",
        "start": {
          "r": 4,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "med-world-cities",
    "theme": "World Coastal Cities",
    "difficulty": "medium",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "M",
        "O",
        "M",
        "B",
        "A",
        "S",
        "A",
        "L",
        "C",
        "S"
      ],
      [
        "L",
        "L",
        "A",
        "G",
        "O",
        "S",
        "S",
        "I",
        "A",
        "P"
      ],
      [
        "E",
        "I",
        "T",
        "Y",
        "M",
        "K",
        "I",
        "S",
        "I",
        "D"
      ],
      [
        "R",
        "E",
        "S",
        "O",
        "G",
        "H",
        "R",
        "B",
        "R",
        "U"
      ],
      [
        "K",
        "F",
        "R",
        "P",
        "K",
        "I",
        "S",
        "O",
        "O",
        "B"
      ],
      [
        "J",
        "K",
        "R",
        "H",
        "T",
        "Y",
        "K",
        "N",
        "S",
        "A"
      ],
      [
        "M",
        "M",
        "I",
        "A",
        "M",
        "I",
        "O",
        "M",
        "X",
        "I"
      ],
      [
        "U",
        "U",
        "L",
        "D",
        "A",
        "K",
        "A",
        "R",
        "T",
        "V"
      ],
      [
        "Q",
        "K",
        "F",
        "R",
        "S",
        "Y",
        "D",
        "N",
        "E",
        "Y"
      ],
      [
        "D",
        "A",
        "L",
        "L",
        "A",
        "S",
        "V",
        "A",
        "Q",
        "W"
      ]
    ],
    "targets": [
      "LAGOS",
      "MIAMI",
      "LISBON",
      "SYDNEY",
      "TOKYO",
      "CAIRO",
      "DUBAI",
      "DAKAR",
      "DALLAS",
      "MOMBASA"
    ],
    "placements": [
      {
        "word": "LAGOS",
        "start": {
          "r": 1,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "MIAMI",
        "start": {
          "r": 6,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "LISBON",
        "start": {
          "r": 0,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "SYDNEY",
        "start": {
          "r": 8,
          "c": 4
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "TOKYO",
        "start": {
          "r": 2,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 1
        }
      },
      {
        "word": "CAIRO",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "DUBAI",
        "start": {
          "r": 2,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "DAKAR",
        "start": {
          "r": 7,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "DALLAS",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "MOMBASA",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "med-tropical-fruits",
    "theme": "Tropical Fruits",
    "difficulty": "medium",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "C",
        "O",
        "C",
        "O",
        "N",
        "U",
        "T",
        "P",
        "C",
        "K"
      ],
      [
        "T",
        "X",
        "M",
        "U",
        "U",
        "T",
        "T",
        "A",
        "A",
        "L"
      ],
      [
        "O",
        "A",
        "H",
        "A",
        "O",
        "G",
        "V",
        "P",
        "S",
        "T"
      ],
      [
        "O",
        "X",
        "N",
        "R",
        "N",
        "A",
        "A",
        "A",
        "H",
        "O"
      ],
      [
        "N",
        "J",
        "R",
        "A",
        "U",
        "G",
        "R",
        "Y",
        "E",
        "W"
      ],
      [
        "F",
        "A",
        "T",
        "G",
        "N",
        "H",
        "O",
        "A",
        "W",
        "L"
      ],
      [
        "C",
        "W",
        "U",
        "K",
        "Y",
        "A",
        "R",
        "H",
        "O",
        "E"
      ],
      [
        "F",
        "O",
        "P",
        "H",
        "L",
        "Z",
        "S",
        "Z",
        "W",
        "M"
      ],
      [
        "S",
        "D",
        "A",
        "B",
        "A",
        "N",
        "A",
        "N",
        "A",
        "O"
      ],
      [
        "O",
        "R",
        "A",
        "N",
        "G",
        "E",
        "P",
        "T",
        "A",
        "N"
      ]
    ],
    "targets": [
      "MANGO",
      "PAPAYA",
      "BANANA",
      "GUAVA",
      "ORANGE",
      "CASHEW",
      "LEMON",
      "COCONUT",
      "ANANAS",
      "CARROT"
    ],
    "placements": [
      {
        "word": "MANGO",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 1
        }
      },
      {
        "word": "PAPAYA",
        "start": {
          "r": 0,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "BANANA",
        "start": {
          "r": 8,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "GUAVA",
        "start": {
          "r": 5,
          "c": 3
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "ORANGE",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CASHEW",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "LEMON",
        "start": {
          "r": 5,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "COCONUT",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "ANANAS",
        "start": {
          "r": 2,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 1
        }
      },
      {
        "word": "CARROT",
        "start": {
          "r": 6,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      }
    ]
  },
  {
    "id": "med-track-events",
    "theme": "Track & Field Events",
    "difficulty": "medium",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "J",
        "A",
        "V",
        "E",
        "L",
        "I",
        "N",
        "S",
        "L",
        "S"
      ],
      [
        "K",
        "R",
        "D",
        "P",
        "E",
        "I",
        "Y",
        "M",
        "K",
        "I"
      ],
      [
        "A",
        "C",
        "I",
        "S",
        "L",
        "A",
        "L",
        "O",
        "M",
        "R"
      ],
      [
        "R",
        "H",
        "S",
        "E",
        "S",
        "G",
        "G",
        "H",
        "R",
        "T"
      ],
      [
        "A",
        "E",
        "C",
        "K",
        "F",
        "N",
        "E",
        "R",
        "N",
        "P"
      ],
      [
        "T",
        "R",
        "U",
        "I",
        "I",
        "L",
        "S",
        "I",
        "J",
        "R"
      ],
      [
        "E",
        "Y",
        "S",
        "W",
        "D",
        "K",
        "R",
        "R",
        "H",
        "E"
      ],
      [
        "T",
        "K",
        "O",
        "R",
        "S",
        "P",
        "M",
        "M",
        "X",
        "L"
      ],
      [
        "U",
        "R",
        "U",
        "U",
        "S",
        "L",
        "T",
        "V",
        "Q",
        "A"
      ],
      [
        "K",
        "H",
        "F",
        "V",
        "A",
        "U",
        "L",
        "T",
        "R",
        "Y"
      ]
    ],
    "targets": [
      "SPRINT",
      "HURDLE",
      "RELAY",
      "JAVELIN",
      "DISCUS",
      "VAULT",
      "ARCHERY",
      "ROWING",
      "SLALOM",
      "KARATE"
    ],
    "placements": [
      {
        "word": "SPRINT",
        "start": {
          "r": 8,
          "c": 4
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "HURDLE",
        "start": {
          "r": 9,
          "c": 1
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "RELAY",
        "start": {
          "r": 5,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "JAVELIN",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "DISCUS",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "VAULT",
        "start": {
          "r": 9,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "ARCHERY",
        "start": {
          "r": 0,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "ROWING",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "SLALOM",
        "start": {
          "r": 2,
          "c": 3
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "KARATE",
        "start": {
          "r": 1,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "hard-ancient-empires",
    "theme": "Ancient Empires & History",
    "difficulty": "hard",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "P",
        "H",
        "A",
        "R",
        "A",
        "O",
        "H",
        "K",
        "K",
        "T"
      ],
      [
        "E",
        "M",
        "P",
        "E",
        "R",
        "O",
        "R",
        "I",
        "F",
        "R"
      ],
      [
        "R",
        "P",
        "I",
        "S",
        "J",
        "K",
        "R",
        "N",
        "B",
        "I"
      ],
      [
        "R",
        "M",
        "Y",
        "D",
        "H",
        "Y",
        "O",
        "G",
        "A",
        "B"
      ],
      [
        "T",
        "O",
        "R",
        "I",
        "K",
        "T",
        "I",
        "D",
        "B",
        "U"
      ],
      [
        "S",
        "N",
        "U",
        "M",
        "M",
        "S",
        "R",
        "O",
        "Y",
        "T"
      ],
      [
        "M",
        "A",
        "T",
        "A",
        "X",
        "A",
        "R",
        "M",
        "L",
        "E"
      ],
      [
        "U",
        "R",
        "N",
        "R",
        "U",
        "N",
        "A",
        "L",
        "O",
        "T"
      ],
      [
        "V",
        "C",
        "E",
        "Y",
        "Q",
        "Y",
        "W",
        "K",
        "N",
        "F"
      ],
      [
        "R",
        "H",
        "C",
        "P",
        "V",
        "D",
        "A",
        "Q",
        "W",
        "N"
      ]
    ],
    "targets": [
      "PHARAOH",
      "KINGDOM",
      "DYNASTY",
      "PYRAMID",
      "EMPEROR",
      "WARRIOR",
      "BABYLON",
      "TRIBUTE",
      "MONARCH",
      "CENTURY"
    ],
    "placements": [
      {
        "word": "PHARAOH",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "KINGDOM",
        "start": {
          "r": 0,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "DYNASTY",
        "start": {
          "r": 9,
          "c": 5
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "PYRAMID",
        "start": {
          "r": 9,
          "c": 3
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "EMPEROR",
        "start": {
          "r": 1,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "WARRIOR",
        "start": {
          "r": 8,
          "c": 6
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "BABYLON",
        "start": {
          "r": 2,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "TRIBUTE",
        "start": {
          "r": 0,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "MONARCH",
        "start": {
          "r": 3,
          "c": 1
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "CENTURY",
        "start": {
          "r": 9,
          "c": 2
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "hard-space-missions",
    "theme": "Deep Space Exploration",
    "difficulty": "hard",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "A",
        "S",
        "T",
        "E",
        "R",
        "O",
        "I",
        "D",
        "J",
        "K"
      ],
      [
        "F",
        "E",
        "C",
        "L",
        "I",
        "P",
        "S",
        "E",
        "U",
        "R"
      ],
      [
        "G",
        "A",
        "L",
        "A",
        "X",
        "Y",
        "Y",
        "P",
        "P",
        "C"
      ],
      [
        "I",
        "S",
        "E",
        "R",
        "J",
        "K",
        "T",
        "R",
        "I",
        "A"
      ],
      [
        "A",
        "H",
        "L",
        "E",
        "C",
        "T",
        "I",
        "K",
        "T",
        "P"
      ],
      [
        "L",
        "S",
        "T",
        "G",
        "O",
        "M",
        "V",
        "M",
        "E",
        "S"
      ],
      [
        "U",
        "X",
        "T",
        "A",
        "S",
        "U",
        "A",
        "U",
        "R",
        "U"
      ],
      [
        "B",
        "L",
        "U",
        "Y",
        "M",
        "T",
        "R",
        "V",
        "Q",
        "L"
      ],
      [
        "E",
        "K",
        "H",
        "O",
        "O",
        "F",
        "G",
        "R",
        "V",
        "E"
      ],
      [
        "N",
        "A",
        "S",
        "V",
        "S",
        "Q",
        "W",
        "N",
        "F",
        "F"
      ]
    ],
    "targets": [
      "GALAXY",
      "COSMOS",
      "NEBULA",
      "JUPITER",
      "VOYAGER",
      "SHUTTLE",
      "ECLIPSE",
      "GRAVITY",
      "ASTEROID",
      "CAPSULE"
    ],
    "placements": [
      {
        "word": "GALAXY",
        "start": {
          "r": 2,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "COSMOS",
        "start": {
          "r": 4,
          "c": 4
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "NEBULA",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "JUPITER",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "VOYAGER",
        "start": {
          "r": 9,
          "c": 3
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "SHUTTLE",
        "start": {
          "r": 9,
          "c": 2
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "ECLIPSE",
        "start": {
          "r": 1,
          "c": 1
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "GRAVITY",
        "start": {
          "r": 8,
          "c": 6
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "ASTEROID",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CAPSULE",
        "start": {
          "r": 2,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "hard-nigerian-heritage",
    "theme": "Nigerian Heritage & Pride",
    "difficulty": "hard",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "C",
        "A",
        "L",
        "A",
        "B",
        "A",
        "S",
        "H",
        "Z",
        "K"
      ],
      [
        "F",
        "R",
        "T",
        "A",
        "L",
        "E",
        "N",
        "T",
        "U",
        "P"
      ],
      [
        "B",
        "E",
        "N",
        "U",
        "E",
        "I",
        "S",
        "J",
        "M",
        "K"
      ],
      [
        "R",
        "A",
        "H",
        "K",
        "D",
        "T",
        "K",
        "S",
        "A",
        "C"
      ],
      [
        "M",
        "N",
        "M",
        "W",
        "A",
        "X",
        "U",
        "U",
        "R",
        "A"
      ],
      [
        "L",
        "U",
        "A",
        "A",
        "E",
        "T",
        "V",
        "Q",
        "O",
        "T"
      ],
      [
        "K",
        "D",
        "D",
        "R",
        "H",
        "F",
        "R",
        "V",
        "C",
        "S"
      ],
      [
        "A",
        "A",
        "I",
        "A",
        "K",
        "Q",
        "W",
        "N",
        "K",
        "E"
      ],
      [
        "F",
        "K",
        "R",
        "F",
        "O",
        "C",
        "T",
        "C",
        "H",
        "F"
      ],
      [
        "Q",
        "R",
        "E",
        "M",
        "N",
        "I",
        "G",
        "A",
        "L",
        "A"
      ]
    ],
    "targets": [
      "CALABASH",
      "NOKHEAD",
      "FESTAC",
      "KWARA",
      "BENUE",
      "ADIRE",
      "IGALA",
      "TALENT",
      "KADUNA",
      "ZUMAROCK"
    ],
    "placements": [
      {
        "word": "CALABASH",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "NOKHEAD",
        "start": {
          "r": 9,
          "c": 4
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "FESTAC",
        "start": {
          "r": 8,
          "c": 9
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "KWARA",
        "start": {
          "r": 3,
          "c": 3
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "BENUE",
        "start": {
          "r": 2,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "ADIRE",
        "start": {
          "r": 5,
          "c": 2
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "IGALA",
        "start": {
          "r": 9,
          "c": 5
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "TALENT",
        "start": {
          "r": 1,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "KADUNA",
        "start": {
          "r": 8,
          "c": 1
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "ZUMAROCK",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "hard-deep-oceans",
    "theme": "Deep Ocean Mysteries",
    "difficulty": "hard",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "P",
        "L",
        "A",
        "N",
        "K",
        "T",
        "O",
        "N",
        "B",
        "K"
      ],
      [
        "D",
        "S",
        "U",
        "P",
        "O",
        "T",
        "C",
        "O",
        "A",
        "T"
      ],
      [
        "O",
        "F",
        "R",
        "P",
        "I",
        "S",
        "T",
        "J",
        "R",
        "K"
      ],
      [
        "L",
        "R",
        "H",
        "T",
        "K",
        "N",
        "I",
        "E",
        "N",
        "L"
      ],
      [
        "P",
        "S",
        "M",
        "M",
        "E",
        "M",
        "N",
        "X",
        "A",
        "K"
      ],
      [
        "H",
        "U",
        "U",
        "R",
        "A",
        "C",
        "L",
        "S",
        "C",
        "R"
      ],
      [
        "I",
        "T",
        "R",
        "N",
        "H",
        "V",
        "S",
        "Q",
        "L",
        "A"
      ],
      [
        "N",
        "U",
        "U",
        "P",
        "K",
        "Y",
        "F",
        "R",
        "E",
        "K"
      ],
      [
        "C",
        "S",
        "V",
        "L",
        "B",
        "A",
        "Q",
        "W",
        "N",
        "E"
      ],
      [
        "T",
        "F",
        "F",
        "A",
        "C",
        "O",
        "R",
        "A",
        "L",
        "N"
      ]
    ],
    "targets": [
      "TRENCH",
      "ABYSSAL",
      "TSUNAMI",
      "CORAL",
      "PLANKTON",
      "DOLPHIN",
      "CURRENT",
      "KRAKEN",
      "OCTOPUS",
      "BARNACLE"
    ],
    "placements": [
      {
        "word": "TRENCH",
        "start": {
          "r": 1,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": -1
        }
      },
      {
        "word": "ABYSSAL",
        "start": {
          "r": 9,
          "c": 3
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "TSUNAMI",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "CORAL",
        "start": {
          "r": 9,
          "c": 4
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "PLANKTON",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "DOLPHIN",
        "start": {
          "r": 1,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "CURRENT",
        "start": {
          "r": 8,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "KRAKEN",
        "start": {
          "r": 4,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "OCTOPUS",
        "start": {
          "r": 1,
          "c": 7
        },
        "direction": {
          "dr": 0,
          "dc": -1
        }
      },
      {
        "word": "BARNACLE",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "hard-minerals-gems",
    "theme": "Minerals & Precious Gems",
    "difficulty": "hard",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "S",
        "A",
        "P",
        "P",
        "H",
        "I",
        "R",
        "E",
        "T",
        "K"
      ],
      [
        "C",
        "H",
        "T",
        "U",
        "M",
        "S",
        "I",
        "B",
        "I",
        "F"
      ],
      [
        "E",
        "R",
        "Q",
        "U",
        "A",
        "R",
        "T",
        "Z",
        "T",
        "R"
      ],
      [
        "T",
        "D",
        "Y",
        "P",
        "I",
        "S",
        "J",
        "K",
        "A",
        "D"
      ],
      [
        "I",
        "L",
        "R",
        "S",
        "H",
        "T",
        "K",
        "S",
        "N",
        "P"
      ],
      [
        "N",
        "A",
        "M",
        "M",
        "T",
        "X",
        "Z",
        "O",
        "I",
        "Y"
      ],
      [
        "A",
        "R",
        "U",
        "U",
        "L",
        "A",
        "M",
        "T",
        "U",
        "R"
      ],
      [
        "R",
        "E",
        "V",
        "Q",
        "P",
        "A",
        "L",
        "K",
        "M",
        "I"
      ],
      [
        "G",
        "M",
        "F",
        "O",
        "I",
        "R",
        "V",
        "A",
        "Q",
        "T"
      ],
      [
        "W",
        "E",
        "T",
        "D",
        "N",
        "F",
        "F",
        "C",
        "T",
        "E"
      ]
    ],
    "targets": [
      "DIAMOND",
      "EMERALD",
      "SAPPHIRE",
      "CRYSTAL",
      "GRANITE",
      "BISMUTH",
      "QUARTZ",
      "TITANIUM",
      "TOPAZ",
      "PYRITE"
    ],
    "placements": [
      {
        "word": "DIAMOND",
        "start": {
          "r": 9,
          "c": 3
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "EMERALD",
        "start": {
          "r": 9,
          "c": 1
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "SAPPHIRE",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "CRYSTAL",
        "start": {
          "r": 1,
          "c": 0
        },
        "direction": {
          "dr": 1,
          "dc": 1
        }
      },
      {
        "word": "GRANITE",
        "start": {
          "r": 8,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "BISMUTH",
        "start": {
          "r": 1,
          "c": 7
        },
        "direction": {
          "dr": 0,
          "dc": -1
        }
      },
      {
        "word": "QUARTZ",
        "start": {
          "r": 2,
          "c": 2
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "TITANIUM",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "TOPAZ",
        "start": {
          "r": 9,
          "c": 2
        },
        "direction": {
          "dr": -1,
          "dc": 1
        }
      },
      {
        "word": "PYRITE",
        "start": {
          "r": 4,
          "c": 9
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  },
  {
    "id": "hard-olympic-feats",
    "theme": "Olympic Feats & Legends",
    "difficulty": "hard",
    "rows": 10,
    "cols": 10,
    "grid": [
      [
        "C",
        "H",
        "A",
        "M",
        "P",
        "I",
        "O",
        "N",
        "S",
        "K"
      ],
      [
        "F",
        "R",
        "P",
        "I",
        "S",
        "P",
        "L",
        "V",
        "T",
        "J"
      ],
      [
        "N",
        "K",
        "R",
        "H",
        "G",
        "O",
        "Y",
        "I",
        "A",
        "T"
      ],
      [
        "D",
        "O",
        "T",
        "K",
        "Y",
        "D",
        "M",
        "C",
        "D",
        "S"
      ],
      [
        "R",
        "S",
        "H",
        "M",
        "M",
        "I",
        "P",
        "T",
        "I",
        "I"
      ],
      [
        "O",
        "M",
        "X",
        "T",
        "N",
        "U",
        "I",
        "O",
        "U",
        "L"
      ],
      [
        "C",
        "U",
        "U",
        "L",
        "A",
        "M",
        "A",
        "R",
        "M",
        "A"
      ],
      [
        "E",
        "T",
        "V",
        "Q",
        "S",
        "R",
        "N",
        "Y",
        "K",
        "D"
      ],
      [
        "R",
        "F",
        "R",
        "V",
        "T",
        "A",
        "A",
        "Q",
        "W",
        "E"
      ],
      [
        "J",
        "A",
        "V",
        "E",
        "L",
        "I",
        "N",
        "M",
        "N",
        "M"
      ]
    ],
    "targets": [
      "CHAMPION",
      "PODIUM",
      "VICTORY",
      "OLYMPIAN",
      "MARATHON",
      "RECORD",
      "MEDALIST",
      "JAVELIN",
      "GYMNAST",
      "STADIUM"
    ],
    "placements": [
      {
        "word": "CHAMPION",
        "start": {
          "r": 0,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "PODIUM",
        "start": {
          "r": 1,
          "c": 5
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "VICTORY",
        "start": {
          "r": 1,
          "c": 7
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "OLYMPIAN",
        "start": {
          "r": 0,
          "c": 6
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "MARATHON",
        "start": {
          "r": 9,
          "c": 7
        },
        "direction": {
          "dr": -1,
          "dc": -1
        }
      },
      {
        "word": "RECORD",
        "start": {
          "r": 8,
          "c": 0
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "MEDALIST",
        "start": {
          "r": 9,
          "c": 9
        },
        "direction": {
          "dr": -1,
          "dc": 0
        }
      },
      {
        "word": "JAVELIN",
        "start": {
          "r": 9,
          "c": 0
        },
        "direction": {
          "dr": 0,
          "dc": 1
        }
      },
      {
        "word": "GYMNAST",
        "start": {
          "r": 2,
          "c": 4
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      },
      {
        "word": "STADIUM",
        "start": {
          "r": 0,
          "c": 8
        },
        "direction": {
          "dr": 1,
          "dc": 0
        }
      }
    ]
  }
];
