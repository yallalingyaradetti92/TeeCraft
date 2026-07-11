# TeeCraft — Custom T-Shirt Store (Phase 1 MVP)

Online store where customers pick a tee, design it in a live canvas editor
(upload artwork, add text, drag/resize on the shirt), and order it.
Payment is mocked; fulfillment via a print-on-demand partner comes next.

## Stack
- **Backend:** FastAPI + SQLite (SQLAlchemy) — port **8020**
- **Frontend:** React (Vite) + fabric.js canvas editor — port **5173** (proxies `/api` and `/uploads` to the backend)

## Run
```
start.bat
```
First time only:
```
cd backend  && pip install -r requirements.txt
cd frontend && npm install
```

## Pages
- `/` — catalog (3 seeded products: round-neck, polo, oversized)
- `/design/:productId` — canvas editor: color/size pickers, image upload, text, print-area overlay
- `/cart`, `/checkout` — cart in localStorage, mock payment order
- `/admin` — order list with status updates (MOCK_PAID → PRINTING → SHIPPED → DELIVERED)

## Roadmap
- **Phase 1 (this):** catalog, editor, cart, mock checkout, admin
- **Next in Phase 1:** Razorpay payment, print-on-demand partner API (Printrove/Qikink), user accounts
- **Phase 2:** photo-to-design extraction (segmentation + perspective correction + upscaling) with a copyright-check step
- **Phase 3:** AI-generated designs, designer marketplace

## Notes
- Designs are stored as fabric.js canvas JSON + a 2x PNG preview in `backend/uploads/`
- Print charge is a flat ₹199 per customised shirt — `DESIGN_PRINT_CHARGE` in `backend/routers/orders.py` (mirrored in `frontend/src/api.js`)
- DB file `backend/tshirt_store.db` is created and seeded on first start
