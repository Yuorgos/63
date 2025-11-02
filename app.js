import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import path from "path";
import dotenv from "dotenv";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.resolve();

app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(express.static(path.join(__dirname, "public")));

function authenticateJWT(req, res, next) {
    const token = req.cookies.token;
    if (!token) return res.status(401).send("Неавторизовано");

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).send("Недійсний токен");
        req.user = user;
        next();
    });
}

app.get("/", (req, res) => {
    const theme = req.cookies.theme || "light";
    res.render("index", { theme });
});

app.post("/set-theme", (req, res) => {
    const { theme } = req.body;
    res.cookie("theme", theme, { maxAge: 7 * 24 * 3600000 });
    res.redirect("/");
});

const users = [];

app.get("/register", (req, res) => res.render("register.ejs"));
app.get("/login", (req, res) => res.render("login.ejs"));

app.post("/register", (req, res) => {
    const { username, password } = req.body;
    if (users.find((u) => u.username === username))
        return res.status(400).send("Користувач існує");
    users.push({ username, password });
    res.redirect("/login");
});

app.post("/login", (req, res) => {
    const { username, password } = req.body;
    const user = users.find((u) => u.username === username && u.password === password);
    if (!user) return res.status(401).send("Невірні дані");

    const token = jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: "1h" });
    res.cookie("token", token, { httpOnly: true });
    res.redirect("/dashboard");
});

app.get("/dashboard", authenticateJWT, (req, res) => {
    res.render("dashboard", { user: req.user });
});

app.listen(PORT, () => console.log(`✅ Сервер запущено на порту ${PORT}`));