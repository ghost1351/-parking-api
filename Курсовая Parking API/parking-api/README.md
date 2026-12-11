# Parking API

REST API для системы управления парковкой: парковочные места, автомобили, бронирования и история бронирований.

**Стек:** Node.js, Express.js, Prisma ORM, PostgreSQL, JWT, bcrypt, zod.

## ER-диаграмма

```mermaid
erDiagram
    USER ||--o{ CAR : owns
    USER ||--o{ BOOKING : makes
    CAR ||--o{ BOOKING : "used in"
    PARKING_SPOT ||--o{ BOOKING : "reserved in"
    BOOKING ||--o{ BOOKING_HISTORY : logs
    USER ||--o{ BOOKING_HISTORY : "changed by"

    USER {
        int id PK
        string email UK
        string name
        enum role
        string passwordHash
    }
    CAR {
        int id PK
        string plateNumber UK
        string brand
        string model
        int ownerId FK
    }
    PARKING_SPOT {
        int id PK
        string number UK
        string zone
        int floor
        enum status
        decimal pricePerHour
    }
    BOOKING {
        int id PK
        int userId FK
        int carId FK
        int spotId FK
        datetime startTime
        datetime endTime
        enum status
    }
    BOOKING_HISTORY {
        int id PK
        int bookingId FK
        int changedById FK
        enum action
        datetime createdAt
    }
```

## Установка и запуск

### 1. Установите Node.js и PostgreSQL
- Node.js 18+ (https://nodejs.org), проверка: `node -v`
- PostgreSQL 14+ (https://www.postgresql.org/download/), запомните пароль пользователя `postgres`.

### 2. Создайте базу данных
```bash
psql -U postgres -c "CREATE DATABASE parking;"
```
(или через pgAdmin: Create → Database → `parking`).

### 3. Клонируйте и установите зависимости
```bash
git clone <URL репозитория>
cd parking-api
npm install
```

### 4. Настройте `.env`
```bash
cp .env.example .env
```
Откройте `.env`, впишите свой пароль в `DATABASE_URL` и длинный случайный `JWT_SECRET`.

### 5. Подготовьте Prisma (таблицы и тестовые данные)
```bash
npx prisma migrate dev --name init
npm run db:seed
```

### 6. Запустите API
```bash
npm run dev      # режим разработки
npm start        # обычный запуск
```
Сервер: http://localhost:3000, проверка: `GET /api/health`.

### Тестовые аккаунты (seed)
| Email | Пароль | Роль |
|---|---|---|
| admin@example.com | Admin123! | admin |
| alice@example.com | User12345! | user |
| bob@example.com | User12345! | user |

## Общие правила API

- Все запросы и ответы в JSON, заголовок `Content-Type: application/json`.
- Защищённые маршруты требуют заголовок `Authorization: Bearer <JWT>`.
- Формат ошибки: `{ "error": "сообщение", "details": [...] }`.
- Коды: `200` OK, `201` создано, `400` ошибка валидации, `401` нет/неверный токен, `403` недостаточно прав, `404` не найдено, `409` конфликт, `500` внутренняя ошибка.
- `passwordHash` никогда не возвращается. `userId` и `ownerId` всегда берутся из JWT.

## Документация endpoint-ов

### POST /api/auth/register
- **Назначение:** регистрация. Всегда создаёт роль `user` (поле `role` в теле игнорируется).
- **Доступ:** guest. **Заголовки:** `Content-Type: application/json`.
- **Request:**
```json
{ "email": "new@example.com", "name": "New User", "password": "Password123" }
```
- **Response 201:**
```json
{ "id": 4, "email": "new@example.com", "name": "New User", "role": "user", "createdAt": "2026-01-01T10:00:00.000Z" }
```
- **Ошибки:** 400 (неверный email, пароль короче 8 символов), 409 (email занят).

### POST /api/auth/login
- **Назначение:** вход, выдача JWT. **Доступ:** guest.
- **Request:**
```json
{ "email": "alice@example.com", "password": "User12345!" }
```
- **Response 200:**
```json
{ "token": "eyJhbGciOi...", "user": { "id": 2, "email": "alice@example.com", "name": "Alice", "role": "user", "createdAt": "..." } }
```
- **Ошибки:** 400, 401 (неверный email или пароль).

### GET /api/spots
- **Назначение:** список мест. **Доступ:** guest, user, admin.
- **Query:** `zone` (например `A`), `status` (`available` | `maintenance`).
- **Response 200:**
```json
[ { "id": 1, "number": "A-01", "zone": "A", "floor": 1, "status": "available", "pricePerHour": "300" } ]
```
- **Ошибки:** 400 (неверный status).

### GET /api/spots/:id
- **Назначение:** место по ID. **Доступ:** guest, user, admin.
- **Response 200:** объект места (как выше). **Ошибки:** 400 (ID не число), 404.

### POST /api/spots
- **Назначение:** создать место. **Доступ:** admin. **Заголовки:** `Authorization`, `Content-Type`.
- **Request:**
```json
{ "number": "C-01", "zone": "C", "floor": 3, "status": "available", "pricePerHour": 150 }
```
- **Response 201:** созданное место. **Ошибки:** 400, 401, 403, 409 (номер занят).

### PATCH /api/spots/:id
- **Назначение:** изменить место (любые поля). **Доступ:** admin.
- **Request:** `{ "status": "maintenance" }`
- **Response 200:** обновлённое место. **Ошибки:** 400, 401, 403, 404, 409.

### DELETE /api/spots/:id
- **Назначение:** удалить место. **Доступ:** admin.
- **Response 200:** `{ "message": "Spot deleted" }`
- **Ошибки:** 401, 403, 404, 409 (у места есть брони).

### GET /api/cars
- **Назначение:** свои автомобили (admin видит все). **Доступ:** user, admin. **Заголовки:** `Authorization`.
- **Response 200:**
```json
[ { "id": 1, "plateNumber": "123ABC02", "brand": "Toyota", "model": "Camry", "ownerId": 2 } ]
```
- **Ошибки:** 401.

### POST /api/cars
- **Назначение:** добавить автомобиль (владелец = пользователь из JWT). **Доступ:** user, admin.
- **Request:**
```json
{ "plateNumber": "555KZ02", "brand": "Kia", "model": "Rio" }
```
- **Response 201:** созданный автомобиль. **Ошибки:** 400, 401, 409 (госномер уже есть).

### PATCH /api/cars/:id
- **Назначение:** изменить автомобиль. **Доступ:** владелец или admin.
- **Request:** `{ "model": "K5" }` **Response 200:** автомобиль. **Ошибки:** 400, 401, 403, 404, 409.

### DELETE /api/cars/:id
- **Назначение:** удалить автомобиль. **Доступ:** владелец или admin.
- **Response 200:** `{ "message": "Car deleted" }` **Ошибки:** 401, 403, 404, 409 (есть брони).

### GET /api/bookings
- **Назначение:** список броней (user: свои, admin: все) с местом и авто (Prisma `include`).
- **Доступ:** user, admin. **Query:** `status` (`active` | `completed` | `cancelled`).
- **Response 200:**
```json
[ {
  "id": 1, "userId": 2, "carId": 1, "spotId": 1,
  "startTime": "2026-12-10T09:00:00.000Z", "endTime": "2026-12-10T12:00:00.000Z", "status": "active",
  "spot": { "id": 1, "number": "A-01", "zone": "A", "floor": 1, "pricePerHour": "300" },
  "car": { "id": 1, "plateNumber": "123ABC02", "brand": "Toyota", "model": "Camry" }
} ]
```
- **Ошибки:** 400, 401.

### GET /api/bookings/:id
- **Назначение:** бронь по ID с местом, авто и пользователем (`include`/`select`). **Доступ:** владелец или admin.
- **Response 200:** объект брони + `"user": { "id", "name", "email" }`. **Ошибки:** 400, 401, 403, 404.

### POST /api/bookings
- **Назначение:** создать бронь. Запись в историю создаётся в той же транзакции. **Доступ:** user, admin.
- **Request:**
```json
{ "spotId": 1, "carId": 1, "startTime": "2026-12-10T09:00:00Z", "endTime": "2026-12-10T12:00:00Z" }
```
- **Response 201:** созданная бронь (как в списке).
- **Ошибки:** 400 (`endTime <= startTime`, место на обслуживании), 401, 403 (чужое авто), 404 (нет места/авто), 409 (пересечение по времени).

### PATCH /api/bookings/:id
- **Назначение:** изменить время или отменить/завершить. **Доступ:** владелец или admin (`completed` только admin).
- **Request:** `{ "startTime": "2026-12-10T10:00:00Z" }` или `{ "status": "cancelled" }`
- **Response 200:** обновлённая бронь.
- **Ошибки:** 400, 401, 403, 404, 409 (пересечение или бронь не active).

### DELETE /api/bookings/:id
- **Назначение:** удалить бронь. **Доступ:** только admin.
- **Response 200:** `{ "message": "Booking deleted" }` **Ошибки:** 401, 403, 404.

### GET /api/bookings/:id/history
- **Назначение:** история действий по брони (связанная сущность). **Доступ:** владелец или admin.
- **Response 200:**
```json
[ { "id": 1, "bookingId": 1, "changedById": 2, "action": "created", "createdAt": "...", "changedBy": { "id": 2, "name": "Alice" } } ]
```
- **Ошибки:** 400, 401, 403, 404.

### GET /api/users
- **Назначение:** список пользователей. **Доступ:** admin. **Response 200:** массив пользователей без `passwordHash`. **Ошибки:** 401, 403.

### PATCH /api/users/:id/role
- **Назначение:** сменить роль. **Доступ:** admin.
- **Request:** `{ "role": "admin" }` **Response 200:** пользователь. **Ошибки:** 400, 401, 403, 404.

## Матрица прав

| Действие | guest | user | admin |
|---|:-:|:-:|:-:|
| register, login | да | да | да |
| GET spots | да | да | да |
| POST/PATCH/DELETE spots | 401 | 403 | да |
| cars (свои) | 401 | да | да (все) |
| bookings: список, создание, чтение, изменение | 401 | свои | все |
| DELETE booking | 401 | 403 | да |
| users, смена роли | 401 | 403 | да |

## Тестирование (Postman или curl)

Примеры для bash (в Windows удобнее Postman или Git Bash).

```bash
# 1. Получить JWT пользователя
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"User12345!"}'
# сохраните token:  export TOKEN="..."

# 2. Без токена -> 401
curl -i http://localhost:3000/api/bookings

# 3. CRUD бронирований
curl -X POST http://localhost:3000/api/bookings -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"spotId":1,"carId":1,"startTime":"2026-12-10T09:00:00Z","endTime":"2026-12-10T12:00:00Z"}'
curl http://localhost:3000/api/bookings        -H "Authorization: Bearer $TOKEN"
curl http://localhost:3000/api/bookings/1      -H "Authorization: Bearer $TOKEN"
curl -X PATCH http://localhost:3000/api/bookings/1 -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"cancelled"}'
curl http://localhost:3000/api/bookings/1/history -H "Authorization: Bearer $TOKEN"

# 4. Конфликт времени -> 409 (повторите POST с тем же местом и временем)

# 5. user на admin-маршруте -> 403
curl -i http://localhost:3000/api/users -H "Authorization: Bearer $TOKEN"

# 6. Войдите как admin@example.com и повторите: GET /api/users -> 200, DELETE /api/bookings/1 -> 200
```

## Структура проекта

```
prisma/        schema.prisma, seed.js
src/config/        env.js, prisma.js
src/middleware/    requireAuth, requireRole, validate, errorHandler
src/routes/        маршруты
src/controllers/   обработчики HTTP
src/services/      бизнес-логика и работа с Prisma
src/validators/    zod-схемы
```
