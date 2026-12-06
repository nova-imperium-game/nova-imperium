---
art: behoben
---

Die Nachtruhe liest die Zeitzone des Servers jetzt zuerst aus `TZ` des laufenden Threads. Damit stimmt sie auch dort, wo die Laufzeit eine spätere Änderung von `TZ` nicht übernimmt (nächtliche Mutationsprüfung).
