const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

app.use(express.static("public"));

let waiting = [];

// 👉 familles de mots
function sameFamily(a, b) {
    const families = {
        musique: ["musique", "son", "chanson", "guitare", "piano"],
        sport: ["sport", "foot", "basket", "tennis", "match"],
        chat: ["chat", "chien", "animal", "pet"],
        tech: ["code", "ordinateur", "internet", "ia", "programmation"]
    };

    for (let key in families) {
        if (families[key].includes(a) && families[key].includes(b)) {
            return true;
        }
    }
    return false;
}

io.on("connection", (socket) => {

    socket.on("find", (word) => {
        socket.word = word;

        let matchIndex = waiting.findIndex(u =>
            sameFamily(u.word, word)
        );

        if (matchIndex !== -1) {
            let partner = waiting[matchIndex].socket;

            socket.partner = partner;
            partner.partner = socket;

            socket.emit("matched");
            partner.emit("matched");

            waiting.splice(matchIndex, 1);
        } else {
            waiting.push({ socket, word });
        }
    });

    socket.on("message", (msg) => {
        if (socket.partner) {
            socket.partner.emit("message", msg);
        }
    });

    // ❌ arrêter chat
    socket.on("stop", () => {
        if (socket.partner) {
            socket.partner.emit("stopped");
            socket.partner.partner = null;
        }
        socket.partner = null;
    });

    // ❌ déconnexion
    socket.on("disconnect", () => {
        waiting = waiting.filter(u => u.socket !== socket);

        if (socket.partner) {
            socket.partner.emit("stopped");
            socket.partner.partner = null;
        }
    });

});

http.listen(3000, () => {
    console.log("Serveur lancé sur http://localhost:3000");
});