# Git Workflow

## 1. Branch

- `main`: branch stabil.
- `docs/<scope>`: perubahan dokumentasi.
- `feat/<scope>`: fitur baru.
- `fix/<scope>`: perbaikan bug.
- `chore/<scope>`: konfigurasi dan pemeliharaan.

Satu branch sebaiknya mengerjakan satu milestone atau satu perubahan yang saling terkait.

## 2. Sebelum mengubah file

Jalankan dari root repository:

```powershell
git status
git branch --show-current
git remote -v
```

Jika ada perubahan lokal yang belum disimpan, jangan menimpanya. Commit atau stash terlebih dahulu.

## 3. Membuat branch M1.05

Jika branch belum ada:

```powershell
git switch main
git pull origin main
git switch -c docs/m1-05-project-docs
```

Jika `git pull` gagal karena perubahan lokal, berhenti dan periksa `git status`. Jangan menggunakan reset atau force tanpa memahami dampaknya.

## 4. Commit

Dari root repository:

```powershell
git add README.md .editorconfig .github/workflows/ci.yml isometric-survival/README.md isometric-survival/.gitignore isometric-survival/docs
git status
git diff --cached
git commit -m "docs: complete M1.05 project documentation"
```

Periksa staged diff sebelum commit.

## 5. Push dan review

```powershell
git push -u origin docs/m1-05-project-docs
```

Buat Pull Request dari branch tersebut ke `main`. Periksa GitHub Actions sampai workflow CI selesai. Merge setelah perubahan dan pemeriksaan sesuai.

## 6. Commit message

Gunakan awalan:
- `feat:` fitur baru.
- `fix:` perbaikan.
- `docs:` dokumentasi.
- `test:` pengujian.
- `refactor:` restrukturisasi tanpa perubahan perilaku.
- `chore:` konfigurasi atau pemeliharaan.

Contoh:
- `docs: add architecture and coding rules`
- `chore: add CI workflow`
- `feat: implement isometric coordinate utilities`

## 7. File yang tidak boleh di-commit

- `node_modules/`
- `dist/`
- `.env`
- `.env.*` selain `.env.example`
- token, password, private key, dan credential lain

Sebelum push, periksa:

```powershell
git status --short
git ls-files
```

Jika file rahasia pernah masuk commit, menghapus file pada commit berikutnya tidak cukup. Credential harus dirotasi dan riwayat repository perlu ditangani.
