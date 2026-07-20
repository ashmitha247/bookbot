# Smart PCB Inspection Platform — Demo Dashboard

Fake industrial HMI demo for faculty review. Shows what a **Smart PCB Manufacturing Inspection Cell** dashboard can look like — not a student “defect detection” webpage.

All data is simulated locally. No backend, camera, or hardware required.

## Run

```bash
cd dashboard
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## What’s included

- Live production status strip (yield, cameras, queue, AI workers)
- Animated digital twin / conveyor with reject arm
- Live inspection feed + decision badges (PASS / REJECT / REVIEW)
- Inspection timeline log
- Decision engine visualization (YOLO observes → backend decides)
- Manual review queue with Approve / Reject / Reinspect
- Conveyor controls (Start, Pause, E-Stop, servo, capture)
- Analytics: KPIs, pie mix, defect bars, line heat map
- Station health, device metrics, backend service monitor
- Image gallery, alerts, replay, reports, role switcher

## Tabs

| Tab | Purpose |
| --- | --- |
| Overview | Twin + live feed + timeline + decision engine |
| Operations | Controls, review queue, replay, alerts, gallery |
| Analytics | Yield charts + reports + user roles |
| System | Stations, device/backend health |

## Note for demos

Tell reviewers this is a **UI prototype with mock live data** to validate the project direction before hardware integration.
