import "dotenv/config";
import express from "express";
import { PrismaClient } from "./generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "../swagger.json" with { type: "json" };
const PORT = 3000;
const app = express();
app.use(express.json());
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
app.get("/movies", async (_, res) => {
    const movies = await prisma.movie.findMany({
        orderBy: { title: "asc" },
        include: {
            genres: true,
            languages: true,
        },
    });
    res.json(movies);
});
app.post("/movies", async (req, res) => {
    const { title, genreId, languageId, oscarCount, releaseDate } = req.body;
    try {
        const movieWitchSameTitle = await prisma.movie.findFirst({
            where: { title: { equals: title, mode: "insensitive" } },
        });
        if (movieWitchSameTitle) {
            return res
                .status(400)
                .send({ message: "Já existe um filme com esse título" });
        }
        await prisma.movie.create({
            data: {
                title,
                genreId,
                languageId,
                oscarCount,
                releaseDate: new Date(releaseDate),
            },
        });
    }
    catch (error) {
        return res.status(500).send({ message: "Falha ao cadastrar um filme" });
    }
    res.status(201).send();
});
app.put("/movies/:id", async (req, res) => {
    const id = Number(req.params.id);
    try {
        const movie = await prisma.movie.findUnique({ where: { id } });
        if (!movie)
            return res.status(404).send({ message: "Filme não encontrado" });
        const data = { ...req.body };
        data.releaseDate = data.releaseDate
            ? new Date(data.releaseDate)
            : undefined;
        await prisma.movie.update({
            where: { id },
            data,
        });
        res.status(200).send();
    }
    catch (error) {
        return res
            .status(500)
            .send({ message: "Falha ao atualizar o registro do filme" });
    }
});
app.delete("/movies/:id", async (req, res) => {
    const id = Number(req.params.id);
    try {
        const movie = await prisma.movie.findUnique({ where: { id } });
        if (!movie)
            return res.status(404).send({ message: "Filme não encontrado" });
        await prisma.movie.delete({ where: { id } });
    }
    catch (error) {
        return res
            .status(500)
            .send({ message: "Falha ao deletar o registro do filme" });
    }
    res.status(200).send();
});
app.get("/movies/genre/:genreName", async (req, res) => {
    try {
        const movieFiltereByGenre = await prisma.movie.findMany({
            include: {
                genres: true,
                languages: true,
            },
            where: {
                genres: {
                    name: { equals: req.params.genreName, mode: "insensitive" },
                },
            },
        });
        res.status(200).send(movieFiltereByGenre);
    }
    catch (error) {
        res.status(500).send({ message: "Falha ao buscar os filmes por gênero" });
    }
});
app.use("/", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
//# sourceMappingURL=server.js.map