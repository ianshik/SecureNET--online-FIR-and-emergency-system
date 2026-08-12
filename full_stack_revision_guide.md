# Full-Stack Web Development: Revision Guide

This guide summarizes the core concepts of building a modern full-stack application using Next.js (Frontend) and Node.js/Express (Backend), based on the `SecureNET` architecture.

---

## Page 1: Frontend Architecture (Next.js App Router)

Next.js uses a file-system-based router. The structure of your folders dictates the URLs of your application.

### `layout.tsx` vs `page.tsx`
*   **`layout.tsx` (The Wrapper):** This is the shared UI for a route and all its children. It does not re-render when navigating between pages. 
    *   *Example:* The Root Layout contains the `<html>`, `<body>`, global fonts, and elements like a `<Footer>` that appear on every single page.
*   **`page.tsx` (The Content):** This is the unique UI for a specific route. To make a URL accessible (like `/login`), you must create a `login` folder containing a `page.tsx` file.

### Navigation
*   **`<Link href="...">`**: The standard Next.js component for page-to-page navigation. It prevents the default browser refresh, transitions instantly, and even prefetches page data in the background. **No `onClick` handler is required.**
*   **`onClick={...}`**: Used for standard DOM interactions, such as scrolling to a specific section on the *same* page or submitting a form.

---

## Page 2: Frontend State and Form Submission

When a user interacts with a page (like logging in), React handles the data flow securely.

### Form Handling Flow
1.  **The Form:** Built using standard HTML `<form onSubmit={handleSubmit}>`.
2.  **The Trigger:** Pressing "Enter" or clicking the submit button triggers the `onSubmit` event automatically.
3.  **The Handler (`handleSubmit`):** 
    *   Calls `e.preventDefault()` to stop the page from refreshing.
    *   Packages the state variables (e.g., `email`, `password`) into a JSON object.
    *   Sends the data to the backend via an API call (e.g., `fetchApi("/auth/login")`).

### Global State Management (Zustand)
React's default data flow ("prop drilling") is messy for global data. **Zustand** creates a "Global Brain" (a Store) outside the component tree.
*   *Example (`useAuthStore`):* When the backend returns a successful login token, the `login()` function inside the Zustand store is called. It saves the user data globally so that *any* component (like the Navbar or Dashboard) can instantly know the user is authenticated.

---

## Page 3: Backend Architecture (Express.js)

The backend acts as the traffic controller and security gatekeeper for your database.

### The Entry Point (`index.ts`)
Just like `page.tsx` is the start of a frontend route, `index.ts` (or `server.ts`) is the root of the backend. It connects to the database, sets up security, and directs traffic.

### Routing Prefixes
To keep code organized, Express uses routing prefixes:
*   `app.use('/api/auth', authRoutes);`
This tells Express: *"Any request starting with `/api/auth` should be handled by the `authRoutes` file."* Inside `auth.routes.ts`, you only need to define `/login` or `/register`, and Express automatically combines them into `/api/auth/login`.

### `app` vs `http.createServer(app)`
Normally, `app.listen()` is enough to start an Express server. However, if your app requires **WebSockets** (e.g., Socket.io for live tracking or SOS features), you must manually create the raw Node.js HTTP server (`http.createServer(app)`) so that both Express and Socket.io can share the same port.

---

## Page 4: Backend Security & Middlewares

Middlewares are functions that intercept requests before they reach your main logic. They are your bodyguards.

### Global Security Middlewares
*   **`helmet()`:** Automatically adds essential security headers to protect against common web vulnerabilities (like XSS or Clickjacking).
*   **`cors()`:** Cross-Origin Resource Sharing. Explicitly tells the browser that it is safe for your frontend (e.g., `localhost:3000`) to communicate with your backend (e.g., `localhost:5000`). Without this, the browser blocks the connection.
*   **`rateLimit()`:** Prevents DDoS attacks or brute-force login attempts by limiting how many requests a single IP can make in a given timeframe.
*   **`mongoSanitize()`:** Protects against NoSQL injection by cleaning user inputs.

### Data Validation (Zod)
Before talking to the database, controllers use libraries like **Zod** to validate incoming data.
*   *Code:* `const validatedData = loginSchema.parse(req.body);`
*   *Action:* It forces the incoming JSON against a strict blueprint. If the data is missing or malformed (e.g., invalid email), it throws an error immediately, protecting the backend from crashing.

---

## Page 5: Database and The Full Lifecycle

The final step is interacting with the database and completing the cycle.

### Mongoose (Object Data Modeling)
Mongoose allows Node.js to communicate with MongoDB using clean JavaScript syntax instead of raw queries. By defining a `User` model, Mongoose provides built-in methods like:
*   `User.findOne({ email })`: Finds a single record matching the criteria.
*   `User.findById(id)`: Finds a record by its exact database ID.

### The Complete Authentication Flow
Here is the step-by-step summary of the entire lifecycle you traced today:
1.  **Frontend Form:** User types credentials and triggers `onSubmit`.
2.  **API Call:** Frontend sends a POST request with the credentials to `/api/auth/login`.
3.  **Express Router:** `index.ts` routes the request to the `auth.routes.ts` file, which passes it to the `login` controller.
4.  **Validation:** Zod (`loginSchema.parse()`) ensures the data is formatted correctly.
5.  **Database Check:** Mongoose (`User.findOne()`) checks if the email exists.
6.  **Password Check:** `bcrypt.compare()` verifies the hashed password.
7.  **Token Generation:** A secure JWT (JSON Web Token) is created.
8.  **Backend Response:** Backend sends `res.status(200).json(...)` containing the user details and the token.
9.  **State & Storage:** Frontend receives the response, calls Zustand's `login()` function, and stores the token in **Local Storage** and **Cookies**.
10. **Redirect:** The frontend executes `router.push('/dashboard')`. The dashboard sees the token in Local Storage and grants access!
