# kurato

Kumpulan link affiliate Shopee dan Tokopedia yang dikurasi, untuk dipasang di bio Instagram.

TanStack Start, Bun, SQLite (`bun:sqlite`), Better Auth, shadcn/ui, Hugeicons, Biome.

## Jalankan di laptop

```sh
bun install
cp .env.example .env        # lalu isi BETTER_AUTH_SECRET
bun run admin:create        # sekali saja, buat akun admin
bun run dev                 # http://localhost:3000, admin di /admin
```

Coba versi production: `bun run build && bun run start`.

## Perintah

| Perintah        | Fungsi               |
| --------------- | -------------------- |
| `bun test`      | unit test            |
| `bun run check` | Biome + TypeScript   |
| `bun run build` | build ke `.output/`  |
| `bun run start` | jalankan hasil build |

## Environment

| Variabel             | Isi                                             |
| -------------------- | ----------------------------------------------- |
| `BETTER_AUTH_SECRET` | wajib, string acak (`openssl rand -base64 32`)  |
| `BETTER_AUTH_URL`    | alamat situs, mis. `https://kurato.example.com` |
| `DATA_DIR`           | folder database dan foto, default `./data`      |

## Deploy ke VPS

Asumsi: Ubuntu/Debian, Bun ada di `/usr/local/bin/bun`, Caddy terpasang, domain sudah mengarah ke VPS.

1. User dan folder:

   ```sh
   sudo useradd --system --no-create-home kurato
   sudo mkdir -p /opt/kurato /var/lib/kurato
   sudo chown kurato:kurato /var/lib/kurato
   ```

2. Taruh kode di `/opt/kurato`, lalu build:

   ```sh
   cd /opt/kurato
   sudo bun install --frozen-lockfile
   sudo bun run build
   ```

3. Buat `/etc/kurato.env` (`sudo chmod 600 /etc/kurato.env`):

   ```sh
   BETTER_AUTH_SECRET=isi-hasil-openssl-rand
   BETTER_AUTH_URL=https://kurato.example.com
   DATA_DIR=/var/lib/kurato
   ```

4. Buat akun admin:

   ```sh
   sudo -u kurato env DATA_DIR=/var/lib/kurato /usr/local/bin/bun run admin:create
   ```

5. Nyalakan service:

   ```sh
   sudo cp deploy/kurato.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now kurato
   ```

6. Masukkan isi `deploy/Caddyfile` (ganti domainnya) ke `/etc/caddy/Caddyfile`, lalu `sudo systemctl reload caddy`.

Kalau pakai proxy selain Caddy, pastikan proxy **menimpa** header `X-Forwarded-For` dengan IP asli. Pembatasan percobaan login memakai header itu.

## Update

```sh
cd /opt/kurato
# tarik kode terbaru, lalu:
sudo bun install --frozen-lockfile
sudo bun run build
sudo systemctl restart kurato
```

## Backup

Semua data ada di `DATA_DIR`: `kurato.db` dan `uploads/`.

```sh
sudo systemctl stop kurato
sudo tar czf kurato-backup-$(date +%F).tar.gz -C /var/lib kurato
sudo systemctl start kurato
```

## Catatan

- Tombol "Ambil dari link" di admin bersifat coba-coba. Shopee dan Tokopedia sering tidak memberikan foto ke server, jadi upload foto manual adalah cara utamanya.
- Akun admin hanya satu dan pendaftaran publik dimatikan.
