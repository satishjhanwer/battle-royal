# Battle Royal API

## Running

1. Have a MongoDB instance available
2. Set the `TOKEN_SECRET` (required), `DB_URL` (default `mongodb://localhost:27017/battle-royal`) and
   `PORT` (default `3000`) env variables
3. Run `yarn install`
4. Optionally run `yarn import-data` to load the made-up sample battles from `file/battles.csv` into an empty database
5. Run `yarn start` (or `yarn dev` to reload on changes)

## APIs

Steps to generate JWT token

### Create New User

- URL - `http://localhost:3000/user/` (POST)
- Payload

  ```bash
    email:user@example.com
    password:<your password>
    name:Example User
  ```

- Returns

  ```bash
    {
      "message": "User added successfully!!!"
    }
  ```

### Login and Get JWT Token

- URL - `http://localhost:3000/user/login` (POST)
- Payload

  ```bash
    email:user@example.com
    password:<your password>
  ```

- Returns

  ```bash
    {
      "token": <token value>
    }
  ```

Use token which is generated from previous step for further api calls

### Get Locations

- URL - `http://localhost:3000/api/list` (GET)
- Header

  ```bash
    x-access-token: <token value>
  ```

- Returns list of distinct battle locations

### Get Battle Count

- URL - `http://localhost:3000/api/count` (GET)
- Header

  ```bash
    x-access-token: <token value>
  ```

- Returns total no. of battles.

### Search

- URL - `http://localhost:3000/api/search` (GET)
- Header

  ```bash
    x-access-token: <token value>
  ```

- Eg: `/api/search?king=Robb Stark&location=Golden Tooth&battle_type=pitched battle`

### Get Stats

- URL - `http://localhost:3000/api/stats` (GET)
- Header

  ```bash
    x-access-token: <token value>
  ```

- Returns Battle stats.
- Response

  ```bash
  {
    "most_active": {
      "attacker_king": "Joffrey/Tommen Baratheon",
      "defender_king": "Robb Stark",
      "region": "The Riverlands",
      "name": "Siege of Winterfell"
    },
    "attacker_outcome": {
      "win": 32,
      "loss": 5
    },
    "defender_size": {
      "min": 100,
      "max": 20000,
      "avg": 6428.1578947368425
    },
    "battle_type": [
      "",
      "siege",
      "ambush",
      "pitched battle"
    ]
  }
  ```
