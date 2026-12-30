// kopiuje pliki gry do dist/, bez testów i kodu serwera
import { cpSync, rmSync, mkdirSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist'); for (const f of ['index.html', 'uklady.html', 'css', 'js', 'tex']) cpSync(f, 'dist/' + f, { recursive: true });
