# SmartAttend – System Architecture & Database Design

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Angular 14 + Material + Bootstrap 5 + PWA)"]
        EMP["Employee Portal / Mobile PWA\n(Camera QR Scanner)"]
        HR["HR Portal\n(Reports, Approvals, Attendance)"]
        ADM["Admin Portal\n(Users, Shifts, QR Gen, RBAC, Logs)"]
    end

    subgraph Security["API Gateway / NestJS Middleware Pipeline"]
        CORS["CORS & Security Headers"]
        RATE["Throttler Rate Limiting"]
        PIPE["Global ValidationPipe\n(class-validator)"]
        JWT["JwtAuthGuard (Passport-JWT)"]
        RBAC["RolesGuard & PermissionsGuard"]
        FILT["Global Exception Filter & Audit Logger"]
    end

    subgraph Backend["NestJS 8 Application (Node.js 14 Compatible)"]
        AUTH["AuthModule"]
        CORE["Users / Employees / Roles / Permissions"]
        ORG["Departments / Shifts / Holidays / Settings"]
        QR["QRCodeModule\n(HMAC-SHA256 Signed Rotating Tokens)"]
        ATT["AttendanceModule\n(Transactional IN/OUT Engine)"]
        LOG["AttendanceLogsModule & AuditLogModule"]
        LEAVE["LeaveModule"]
        REP["ReportsModule (ExcelJS / PDFKit)"]
        DASH["DashboardModule"]
    end

    subgraph Data["Persistence Layer"]
        MYSQL[("MySQL 8.x Database\n(TypeORM 0.2.45 + Migrations)")]
    end

    EMP & HR & ADM -->|"HTTPS REST + Bearer JWT"| CORS
    CORS --> RATE --> PIPE --> JWT --> RBAC --> FILT
    FILT --> AUTH & CORE & ORG & QR & ATT & LOG & LEAVE & REP & DASH
    AUTH & CORE & ORG & QR & ATT & LOG & LEAVE & REP & DASH --> MYSQL
```

## 2. Database ER Diagram

```mermaid
erDiagram
    ROLE ||--o{ USER : "assigned to"
    ROLE ||--o{ ROLE_PERMISSION : "has"
    PERMISSION ||--o{ ROLE_PERMISSION : "granted to"
    USER ||--o| EMPLOYEE : "linked 1:1"
    DEPARTMENT ||--o{ EMPLOYEE : "contains"
    SHIFT ||--o{ EMPLOYEE : "assigned to"
    EMPLOYEE ||--o{ ATTENDANCE : "records"
    EMPLOYEE ||--o{ ATTENDANCE_LOG : "scans"
    ATTENDANCE ||--o{ ATTENDANCE_LOG : "groups"
    QR_CODE ||--o{ ATTENDANCE_LOG : "used in"
    EMPLOYEE ||--o{ LEAVE : "applies"
    USER ||--o{ LEAVE : "approves"
    USER ||--o{ QR_CODE : "creates"
    USER ||--o{ AUDIT_LOG : "performs"

    ROLE {
        int id PK
        varchar name UK
        varchar description
    }

    PERMISSION {
        int id PK
        varchar name UK
        varchar description
    }

    USER {
        int id PK
        varchar employeeId UK
        varchar email UK
        varchar password
        int roleId FK
        boolean isActive
        varchar refreshTokenHash
        datetime createdAt
        datetime updatedAt
    }

    EMPLOYEE {
        int id PK
        int userId FK, UK
        varchar firstName
        varchar lastName
        varchar phone
        int departmentId FK
        int shiftId FK
        varchar designation
        date joiningDate
        enum employeeStatus
    }

    DEPARTMENT {
        int id PK
        varchar departmentName UK
        varchar description
    }

    SHIFT {
        int id PK
        varchar shiftName UK
        time startTime
        time endTime
        int gracePeriod
        decimal workingHours
        boolean isOvernight
        int breakDurationMinutes
    }

    ATTENDANCE {
        int id PK
        int employeeId FK
        date attendanceDate
        datetime checkInTime
        datetime checkOutTime
        decimal totalWorkingHours
        int breakDurationMinutes
        int lateMinutes
        int earlyDepartureMinutes
        int overtimeMinutes
        enum attendanceStatus
        text correctionReason
        int correctedBy
        datetime createdAt
        datetime updatedAt
    }

    ATTENDANCE_LOG {
        int id PK
        int employeeId FK
        int attendanceId FK
        enum scanType
        datetime scanTimestamp
        int qrCodeId FK
        varchar tokenNonce UK
        varchar deviceInfo
        varchar location
        datetime createdAt
    }

    QR_CODE {
        int id PK
        varchar tokenHash UK
        varchar locationName
        decimal latitude
        decimal longitude
        int geofenceRadiusMeters
        datetime validFrom
        datetime validUntil
        boolean isActive
        int createdBy FK
        datetime createdAt
    }

    LEAVE {
        int id PK
        int employeeId FK
        enum leaveType
        date startDate
        date endDate
        text reason
        enum status
        int approvedBy FK
        text approvalRemarks
        datetime createdAt
    }

    HOLIDAY {
        int id PK
        varchar holidayName
        date holidayDate UK
        varchar description
    }

    AUDIT_LOG {
        int id PK
        int userId FK
        varchar action
        text description
        varchar ipAddress
        datetime createdAt
    }

    SETTING {
        int id PK
        varchar settingKey UK
        text settingValue
        varchar description
        datetime updatedAt
    }
```

## 3. Secure QR Attendance Sequence

```mermaid
sequenceDiagram
    participant Admin
    participant Backend
    participant DB as MySQL
    participant Employee as Employee PWA

    Admin->>Backend: POST /qr/generate (JWT + ADMIN)
    Backend->>Backend: Create signed JWT/HMAC token (qrId, nonce, exp, loc)
    Backend->>DB: Store SHA-256(token) in qr_codes
    Backend-->>Admin: Return base64 QR Data URL + token + expiry

    Employee->>Employee: Scan QR via camera (html5-qrcode)
    Employee->>Backend: POST /attendance/scan (Bearer JWT + qrToken + deviceInfo + gps?)
    Backend->>Backend: Extract employee identity ONLY from JWT
    Backend->>DB: BEGIN TRANSACTION (pessimistic lock)
    Backend->>Backend: Verify HMAC signature, exp, replay nonce
    Backend->>DB: Check qr_codes.isActive & tokenHash match
    Backend->>DB: Verify employee active & optional geofence
    Backend->>DB: Check cooldown period since last scan
    Backend->>Backend: Determine IN/OUT (1st=IN, 2nd=OUT, 3rd=IN, 4th=OUT)
    Backend->>DB: Upsert Attendance + Calculate hours/late/early/OT
    Backend->>DB: Insert AttendanceLog + AuditLog
    Backend->>DB: COMMIT TRANSACTION
    Backend-->>Employee: 201 Created { scanType, status, checkIn/Out, hours }
```

## 4. Strict Version Compatibility Matrix

| Layer | Package | Version | Runtime Target |
|-------|---------|---------|----------------|
| Backend | `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express` | `^8.4.7` | Node.js 14.x |
| Backend | `@nestjs/typeorm` / `typeorm` | `^8.1.4` / `^0.2.45` | Node.js 14.x |
| Backend | `mysql2` | `^2.3.3` | Node.js 14.x |
| Backend | `@nestjs/jwt` / `@nestjs/passport` / `passport-jwt` | `^8.0.1` / `^8.2.2` / `^4.0.0` | Node.js 14.x |
| Backend | `@nestjs/swagger` / `swagger-ui-express` | `^5.2.1` / `^4.5.0` | Node.js 14.x |
| Backend | `@nestjs/throttler` | `^3.0.1` | Node.js 14.x |
| Backend | `bcryptjs` (pure JS, drop-in bcrypt API) | `^2.4.3` | Node.js 14.x+ |
| Backend | `class-validator` / `class-transformer` | `^0.13.2` / `^0.5.1` | Node.js 14.x |
| Backend | `qrcode` | `^1.5.1` | Node.js 14.x |
| Backend | `exceljs` / `pdfkit` | `^4.3.0` / `^0.13.0` | Node.js 14.x |
| Backend | `date-fns` / `date-fns-tz` | `^2.29.3` / `^1.3.7` | Node.js 14.x |
| Frontend | `@angular/*` | `^14.2.0` | Angular 14 |
| Frontend | `@angular/material`, `@angular/cdk` | `^14.2.0` | Angular 14 |
| Frontend | `@angular/service-worker` | `^14.2.0` | Angular 14 PWA |
| Frontend | `bootstrap` | `^5.2.3` | Responsive UI |
| Frontend | `html5-qrcode` | `^2.3.8` | Camera QR Scan |
| Frontend | `chart.js` | `^3.9.1` | Analytics Charts |
| Frontend | `typescript` | `~4.7.2` | Angular 14 |
| Frontend | `rxjs` | `~7.5.0` | Angular 14 |
