# HEAT - API Reference

- **Base URL (Local):** `http://localhost:3000/api/v1`
- **Base URL (Live):** `https://heat.metesirin.dev/api/v1`
- **Content-Type:** `application/json` (for all POST / PATCH requests)
- **CORS:** Configured for frontend with `credentials: true`

---

## Authentication

Protected routes use the `protect` middleware. Authentication is purely cookie-based:
- **Cookie:** `access_token` (HTTP-only cookie set automatically on login and password change, valid for 7 days).
- Requests from the browser automatically send this cookie with `credentials: "include"`.

---

## Global Response & Error Formats

### Data Formats
- Request bodies and create/update responses use camelCase. Query parameters and records returned by `GET` list and summary endpoints use snake_case.
- Money read from the database (`amount` in `GET` records, `balance`, `budget`, `userBalance`, `total`) is returned as a string, e.g. `"84.50"`. Create/update responses echo the submitted `amount` and `budget` as numbers.
- `balance` is the total spent in the current month, not the money left. It is calculated from this month's spendings and subscription charges, with the month taken from the user's timezone. `userBalance` is the same value after the change.

### Validation Errors (`400 Bad Request`)
```json
{
  "status": "error",
  "message": "Validation error.",
  "errors": [
    {
      "field": "passwordConfirm",
      "message": "Passwords don't match."
    }
  ]
}
```

### Duplicate Entry (`409 Conflict`)
```json
{
  "status": "error",
  "message": "An account or record with this value already exists."
}
```

### Rate Limiting (`429 Too Many Requests`)
- Auth Limiter: 50 requests per 15 minutes.
- Mail Limiter: 10 email requests per 60 minutes.
```json
{
  "status": "error",
  "message": "Too many requests, please try again later."
}
```

### Unauthorized (`401 Unauthorized`)
```json
{
  "status": "error",
  "message": "No JWT provided."
}
```

---

## 1. Authentication Endpoints (`/api/v1/auth`)

### 1.1 Sign Up
* **Address:** `POST /api/v1/auth/signup`
* **Access:** Public (Rate limited: 50 req / 15 min)
* **Request Body:**
  ```json
  {
    "fullName": "Mete Şirin",           // String, 1–100 chars (Required)
    "email": "user@example.com",        // Valid email (Required)
    "password": "Password123!",         // String, 8–64 chars (Required)
    "passwordConfirm": "Password123!",  // Must match password (Required)
    "timeZone": "Europe/Istanbul"       // IANA timezone string (Optional, default: "Europe/Istanbul")
  }
  ```
* **Returns:**
  * `201 Created`
    ```json
    {
      "status": "success",
      "data": {
        "id": 1,
        "fullName": "Mete Şirin",
        "email": "user@example.com"
      },
      "warning": "Optional warning if verification email failed to send"
    }
    ```
  * `400 Bad Request`: Validation failure.
  * `409 Conflict`: Email already exists.

---

### 1.2 Login
* **Address:** `POST /api/v1/auth/login`
* **Access:** Public (Rate limited: 50 req / 15 min)
* **Request Body:**
  ```json
  {
    "email": "user@example.com", // Valid email (Required)
    "password": "Password123!"   // String, 8–64 chars (Required)
  }
  ```
* **Response Headers:** Sets `Set-Cookie: access_token=<jwt>; HttpOnly; Path=/; Max-Age=604800`
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "id": 1,
        "fullName": "Mete Şirin",
        "email": "user@example.com"
      }
    }
    ```
  * `400 Bad Request`: "Email is not verified."
  * `401 Unauthorized`: "Incorrect credentials."

---

### 1.3 Sign Out
* **Address:** `POST /api/v1/auth/signout`
* **Access:** Public / Authenticated (Clears cookie regardless)
* **Response Headers:** Clears cookie `access_token`
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "User signout successful."
    }
    ```

---

### 1.4 Get Current User Profile
* **Address:** `GET /api/v1/auth/me`
* **Access:** Protected (Requires `access_token` cookie)
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "id": 1,
        "fullName": "Mete Şirin",
        "email": "user@example.com",
        "balance": "1250.50",
        "budget": "3000.00",
        "isVerified": true,
        "createdAt": "2026-09-04 18:13:00",
        "time_zone": "Europe/Istanbul",
        "profilePicture": "1de15853-a07d-463c-88ea-9554c5d085d8.jpg" // null without a picture
      }
    }
    ```

---

### 1.5 Update User Information
* **Address:** `PATCH /api/v1/auth/updateuser`
* **Access:** Protected
* **Request Body (at least one required):**
  ```json
  {
    "fullName": "New Name",      // Optional, 1–100 chars
    "timeZone": "America/New_York", // Optional, valid IANA timezone
    "budget": 4500.00            // Optional, positive number
  }
  ```
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "user": {
          "id": 1,
          "fullName": "New Name",
          "budget": 4500.00
        }
      }
    }
    ```
  * `400 Bad Request`: "At least one field value must be provided."

---

### 1.6 Change Password
* **Address:** `POST /api/v1/auth/changepassword`
* **Access:** Protected
* **Request Body:**
  ```json
  {
    "currentPassword": "OldPassword123!",
    "newPassword": "NewPassword123!",
    "newPasswordConfirm": "NewPassword123!"
  }
  ```
* **Returns:**
  * `200 OK` (Refreshes `access_token` cookie)
    ```json
    {
      "status": "success",
      "message": "Password updated successfully."
    }
    ```
  * `400 Bad Request`: Missing fields or passwords do not match.
  * `401 Unauthorized`: "Incorrect current password."

---

### 1.7 Verify Email
* **Address:** `GET /api/v1/auth/verifymail?token=<verification_token>`
* **Access:** Public (Rate limited: 50 req / 15 min)
* **Query Parameters:**
  * `token`: 64-character raw hex token from email link
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Email has been successfully verified."
    }
    ```
  * `400 Bad Request`: "Invalid or already used verification link."

---

### 1.8 Resend Email Verification
* **Address:** `POST /api/v1/auth/resendmail`
* **Access:** Public (Rate limited: 10 emails / 60 min)
* **Request Body:** (or Query `?email=...`)
  ```json
  {
    "email": "user@example.com"
  }
  ```
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "If an account with this email exists and is not yet verified, a verification email has been sent."
    }
    ```

---

### 1.9 Request Password Reset Email
* **Address:** `POST /api/v1/auth/resetpassword`
* **Access:** Public (Rate limited: 10 emails / 60 min)
* **Request Body:**
  ```json
  {
    "email": "user@example.com"
  }
  ```
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "If an account with this email exists, a password reset email has been sent."
    }
    ```

---

### 1.10 Reset Password with Token
* **Address:** `PATCH /api/v1/auth/resetpassword?token=<reset_token>`
* **Access:** Public (Rate limited: 50 req / 15 min)
* **Query Parameters:**
  * `token`: Raw reset token from the email link
* **Request Body:**
  ```json
  {
    "password": "BrandNewPassword123!",
    "passwordConfirm": "BrandNewPassword123!"
  }
  ```
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Account password has been succesfully changed."
    }
    ```

---

### 1.11 Delete Account
* **Address:** `DELETE /api/v1/auth/me`
* **Access:** Protected (Requires `access_token` cookie, Rate limited: 50 req / 15 min)
* **Request Body:**
  ```json
  {
    "password": "Password123!" // String, 1–64 chars (Required to confirm deletion)
  }
  ```
* **Side Effects:**
  * Purges all user records atomically across `spendings`, `subscription_charges`, `subscriptions`, and `users` tables.
  * Deletes the profile picture file.
  * Clears the `access_token` authentication cookie.
  * Immediately invalidates active sessions in compliance with GDPR Art. 17 & KVKK Art. 11 (Right to Erasure).
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Account and all associated data have been permanently deleted."
    }
    ```
  * `400 Bad Request`: "Password is required to confirm account deletion." or "Password is incorrect."
  * `401 Unauthorized`: Missing or invalid session token.

---

### 1.12 Get Profile Picture
* **Address:** `GET /api/v1/auth/me/picture`
* **Access:** Protected. Always returns the signed-in user's own picture.
* **Caching:** Browsers keep the picture for a year. Add the file name as `?v=<profilePicture>`, so the address changes with every new picture. The server ignores the value.
* **Returns:**
  * `200 OK`: The image (`image/jpeg`)
  * `404 Not Found`: "No profile picture was found."

---

### 1.13 Upload Profile Picture
* **Address:** `PUT /api/v1/auth/me/picture`
* **Access:** Protected
* **Headers:** `Content-Type: image/jpeg`
* **Request Body:** The JPEG file itself, up to 200 KB. The client crops and shrinks pictures to 256x256 before sending them.
* **Side Effects:** Replaces and deletes the previous picture.
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Profile picture successfully updated",
      "data": {
        "profilePicture": "1de15853-a07d-463c-88ea-9554c5d085d8.jpg"
      }
    }
    ```
  * `400 Bad Request`: "The picture must be a JPEG image."
  * `413 Payload Too Large`: "The request is too large."

---

### 1.14 Delete Profile Picture
* **Address:** `DELETE /api/v1/auth/me/picture`
* **Access:** Protected
* **Returns:**
  * `200 OK` (also when there was no picture)
    ```json
    {
      "status": "success",
      "message": "Profile picture successfully removed",
      "data": {
        "profilePicture": null
      }
    }
    ```

---

## 2. Spendings Endpoints (`/api/v1/spendings`)

*All Spendings routes are **Protected**.*

### 2.1 Get Spendings List
* **Address:** `GET /api/v1/spendings`
* **Query Parameters (all optional):**
  * `spending_category`: Filter by category (e.g. `Groceries`)
  * `payment_method`: Filter by method: `cash` | `creditCard` | `qr` | `debitCard`
  * `amount_gte`: Minimum amount
  * `amount_lte`: Maximum amount
  * `start_date`: `YYYY-MM-DD`
  * `end_date`: `YYYY-MM-DD`
  * `sort`: `amount` | `created_at` | `spending_category` (Default: `created_at`)
  * `sort_order`: `asc` | `desc` (Default: `desc`)
  * `page`: Integer $\ge 1$ (Default: `1`)
  * `limit`: Integer between $1$ and $100$ (Default: `20`)
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "spendings": [
          {
            "id": 14,
            "user_id": 1,
            "spending_name": "Grocery Store",
            "spending_category": "Food",
            "amount": "84.50",
            "payment_method": "creditCard",
            "created_at": "2026-09-20 14:30:00"
          }
        ]
      },
      "pagination": {
        "totalCount": 42,
        "pageSize": 20,
        "currentPage": 1,
        "totalPages": 3,
        "hasNextPage": true,
        "hasPrevPage": false
      }
    }
    ```

---

### 2.2 Create Spending
* **Address:** `POST /api/v1/spendings`
* **Request Body:**
  ```json
  {
    "spendingName": "Dinner with friends", // String, min 1 char (Required)
    "amount": 65.00,                      // Positive number (Required)
    "spendingCategory": "Restaurants",    // String (Optional, default: "Generic")
    "paymentMethod": "creditCard"         // "cash" | "creditCard" | "qr" | "debitCard" (Optional, default: "cash")
  }
  ```
* **Returns:**
  * `201 Created`
    ```json
    {
      "status": "success",
      "message": "Spending successfully added",
      "data": {
        "spending": {
          "id": 15,
          "spendingName": "Dinner with friends",
          "spendingCategory": "Restaurants",
          "amount": 65.00,
          "paymentMethod": "creditCard"
        },
        "userBalance": "1315.50"
      }
    }
    ```

---

### 2.3 Update Spending
* **Address:** `PATCH /api/v1/spendings/:id`
* **URL Param:** `:id` (Positive integer ID)
* **Request Body (at least one field):**
  ```json
  {
    "spendingName": "Updated Name",       // Optional
    "spendingCategory": "Updated Cat",    // Optional
    "paymentMethod": "debitCard",         // Optional
    "amount": 50.00                       // Optional
  }
  ```
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Spending successfully updated",
      "data": {
        "spending": {
          "id": 15,
          "spendingName": "Updated Name",
          "amount": 50.00
        },
        "userBalance": "1300.50"
      }
    }
    ```

---

### 2.4 Delete Spending
* **Address:** `DELETE /api/v1/spendings/:id`
* **URL Param:** `:id` (Positive integer ID)
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Spending successfully deleted",
      "data": {
        "spendingId": 15,
        "userBalance": "1250.50"
      }
    }
    ```

---

## 3. Subscriptions Endpoints (`/api/v1/subscriptions`)

*All Subscriptions routes are **Protected**.*

### 3.1 Get Subscriptions List
* **Address:** `GET /api/v1/subscriptions`
* **Query Parameters (all optional):**
  * `subscription_category`: Filter by category (the Rent page uses `Rent`)
  * `exclude_category`: Leave out one category (the Subscriptions page leaves out `Rent`)
  * `amount_gte`: Minimum amount
  * `amount_lte`: Maximum amount
  * `sort`: `subscription_category` | `amount` | `start_date` (Default: `amount`)
  * `sort_order`: `asc` | `desc` (Default: `desc`)
  * `page`: Integer $\ge 1$ (Default: `1`)
  * `limit`: Integer between $1$ and $100$ (Default: `20`)
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "subscriptions": [
          {
            "id": 4,
            "user_id": 1,
            "subscription_name": "Spotify",
            "subscription_category": "Entertainment",
            "amount": "10.99",
            "length": 30,
            "start_date": "2026-09-01",
            "next_billing_date": "2026-10-01",
            "created_at": "2026-09-01 10:00:00"
          }
        ]
      },
      "pagination": {
        "totalCount": 3,
        "pageSize": 20,
        "currentPage": 1,
        "totalPages": 1,
        "hasNextPage": false,
        "hasPrevPage": false
      }
    }
    ```

---

### 3.2 Create Subscription
* **Address:** `POST /api/v1/subscriptions`
* **Side Effect:** Saves a charge for every billing date from `startDate` up to today in the user's timezone (at most the latest 1,000). `next_billing_date` is the first date after today that is a multiple of `length` days from `startDate`, or `startDate` itself if it is in the future.
* **Rent:** With `subscriptionCategory` `Rent`, `length` is still required but ignored. It is billed every month on the day of `startDate`, or on the last day of months that are too short.
* **Request Body:**
  ```json
  {
    "subscriptionName": "Netflix",     // String (Required)
    "amount": 19.99,                  // Positive number (Required)
    "length": 30,                     // Positive integer cycle in days (Required)
    "startDate": "2026-09-23",        // ISO Date YYYY-MM-DD (Required)
    "subscriptionCategory": "Streaming" // String (Optional, default: "Generic")
  }
  ```
* **Returns:**
  * `201 Created`
    ```json
    {
      "status": "success",
      "message": "Subscription successfully added",
      "data": {
        "subscription": {
          "id": 5,
          "subscriptionName": "Netflix",
          "subscriptionCategory": "Streaming",
          "amount": 19.99,
          "startDate": "2026-09-23",
          "length": 30,
          "nextBillingDateValue": "2026-10-23"
        },
        "userBalance": "1270.49"
      }
    }
    ```

---

### 3.3 Update Subscription
* **Address:** `PATCH /api/v1/subscriptions/:id`
* **URL Param:** `:id` (Positive integer ID)
* **Side Effect:** If the value of `startDate` or `length` changes, or the category changes to or from `Rent`, `next_billing_date` is recalculated as in the create endpoint and returned as `nextBillingDate`, and this month's charges are replaced with the new billing dates. A new `amount` applies to this month's charges and later ones. Charges from earlier months keep their dates and amounts.
* **Request Body (at least one field):**
  ```json
  {
    "subscriptionName": "Updated Name",    // Optional
    "subscriptionCategory": "Updated Cat", // Optional
    "length": 30,                          // Optional
    "startDate": "2026-09-23",             // Optional, ISO Date YYYY-MM-DD
    "amount": 15.99                        // Optional
  }
  ```
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Subscription successfully updated",
      "data": {
        "subscription": {
          "id": 5,
          "subscriptionName": "Updated Name",
          "length": 30,
          "startDate": "2026-09-23",
          "amount": 15.99,
          "nextBillingDate": "2026-10-23"
        },
        "userBalance": "1266.49"
      }
    }
    ```

---

### 3.4 Delete Subscription
* **Address:** `DELETE /api/v1/subscriptions/:id`
* **URL Param:** `:id` (Positive integer ID)
* **Side Effect:** Past charges are kept and still count in the balance and the breakdown, because the money was spent. Remove one with [Delete Charge](#36-delete-charge).
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Subscription successfully deleted",
      "data": {
        "subscriptionId": 5,
        "userBalance": "1250.50"
      }
    }
    ```

---

### 3.5 List Charges
* **Address:** `GET /api/v1/charges`
* **Access:** Protected
* **Description:** Lists every time a subscription or rent was billed, newest first. `subscription_id` is `null` if the subscription was deleted.
* **Query Parameters (all optional):**
  * `billing_date_gte`, `billing_date_lte`: `YYYY-MM-DD`, both inclusive
  * `sort`: `billing_date` | `amount` (Default: `billing_date`)
  * `sort_order`: `asc` | `desc` (Default: `desc`)
  * `page` (Default: `1`), `limit` (Default: `20`, max `100`)
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "charges": [
          {
            "id": 31,
            "user_id": 1,
            "subscription_id": 5,
            "subscription_name": "Netflix",
            "subscription_category": "Streaming",
            "amount": "19.99",
            "billing_date": "2026-09-23",
            "created_at": "2026-09-23 03:00:00"
          }
        ]
      },
      "pagination": {
        "totalCount": 1,
        "pageSize": 20,
        "currentPage": 1,
        "totalPages": 1,
        "hasNextPage": false,
        "hasPrevPage": false
      }
    }
    ```

---

### 3.6 Delete Charge
* **Address:** `DELETE /api/v1/charges/:id`
* **Access:** Protected
* **URL Param:** `:id` (Positive integer ID)
* **Description:** Removes one charge from the balance and the breakdown. The subscription is not changed, and nightly billing does not add the charge again. Changing the subscription's `startDate`, `length` or rent category later creates this month's charges again.
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "message": "Charge successfully deleted",
      "data": {
        "chargeId": 31,
        "userBalance": "1250.50"
      }
    }
    ```
  * `400 Bad Request`: No charge with this ID belongs to the user.

---

## 4. Summary Endpoints (`/api/v1/summary`)

*All Summary routes are **Protected**.*

### 4.1 Get Dashboard / Monthly Summary
* **Address:** `GET /api/v1/summary`
* **Access:** Protected
* **Description:** Retrieves the user's budget and balance, the 6 most recent spendings of the current month (month boundaries in the user's timezone), the 5 most expensive subscriptions, and `spendingCount`, the total number of spendings this month.
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "user": {
          "full_name": "Mete Şirin",
          "budget": "3000.00",
          "balance": "1250.50"
        },
        "spendings": [
          {
            "id": 14,
            "spending_name": "Grocery Store",
            "spending_category": "Food",
            "amount": "84.50",
            "payment_method": "creditCard",
            "created_at": "2026-09-20 14:30:00"
          }
        ],
        "subscriptions": [
          {
            "id": 4,
            "subscription_name": "Spotify",
            "subscription_category": "Entertainment",
            "amount": "10.99",
            "length": 30,
            "start_date": "2026-09-01",
            "next_billing_date": "2026-10-01",
            "created_at": "2026-09-01 10:00:00"
          }
        ],
        "spendingCount": 12
      }
    }
    ```

---

### 4.2 Get Spending Breakdown
* **Address:** `GET /api/v1/summary/breakdown`
* **Access:** Protected
* **Description:** Totals spendings by category and by payment method, and subscription charges by category, for a date range. All three are ordered by total descending.
* **Query Parameters (all optional, interpreted in the user's timezone):**
  * `start_date`: `YYYY-MM-DD` (Default: first day of the current month)
  * `end_date`: `YYYY-MM-DD`, inclusive (Default: today)
* **Returns:**
  * `200 OK`
    ```json
    {
      "status": "success",
      "data": {
        "categories": [
          { "spending_category": "Food", "total": "420.75", "count": 9 }
        ],
        "paymentMethods": [
          { "payment_method": "creditCard", "total": "420.75", "count": 9 }
        ],
        "subscriptionCategories": [
          { "subscription_category": "Entertainment", "total": "10.99", "count": 1 }
        ]
      }
    }
    ```
  * `400 Bad Request`: Date is not in `YYYY-MM-DD` format.

---

## 5. Health Endpoints (`/api/v1/health`)

*Public server monitoring endpoints.*

### 5.1 Liveness Probe
* **Address:** `GET /api/v1/health/liveness`
* **Returns:** `200 OK` `{"status": "ok"}`

### 5.2 Readiness Probe (Database Check)
* **Address:** `GET /api/v1/health/readiness`
* **Description:** Executes `SELECT 1` against the MySQL database.
* **Returns:** `200 OK` `{"status": "ok"}`, or `500` `{"status": "error", "message": "..."}` if the database is unreachable

---

## Other Docs

- ⚙️ [**Root README (Project Overview)**](../README.md)
- 🛠️ [**Backend & VPS Setup Deep-Dive**](../server/README.md)
- 💻 [**Frontend README**](../client/README.md)
