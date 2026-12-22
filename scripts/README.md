# Dellivery NDR Rescue

**A Multilingual NDR Rescue and Delivery Operations Platform**

Dellivery NDR Rescue is a prototype platform designed to help delivery operations teams recover failed shipments through multilingual customer conversations, TMS integration, and structured delivery resolution workflows.

## 1. Problem Statement

Delivery companies face failed delivery attempts due to reasons such as:

- Customer not reachable
- Incorrect or incomplete address
- Customer unavailable
- COD payment not ready
- Customer requesting another delivery date

Manual follow-ups are time-consuming and often happen too late. This project demonstrates how a multilingual automated workflow can help operations teams respond faster and reduce avoidable Return to Origin (RTO) shipments.

## 2. Key Features

### NDR Operations Dashboard
- Displays shipment records from the dataset.
- Shows NDR reason breakdowns.
- Search and filter shipments.
- Displays shipment status and payment information.

### Multilingual Customer Conversations
- 300 sample conversations.
- Supports English, Hinglish, Hindi, and Tamil.
- Conversation search and filtering.
- PII-masked conversation details.
- Rule-based reply simulator.

### TMS Sandbox Integration
- Retrieves paginated NDR records.
- Retrieves shipment details and timelines.
- Supports retry handling for transient failures.
- Uses idempotency keys for write requests.

### Delivery Resolution Workflows
- Delivery reattempt request.
- Address update with pincode serviceability validation.
- COD-to-prepaid conversion.
- RTO request with customer consent validation.
- Customer opt-out protection.

### Safety and Privacy
- STOP requests block further messaging.
- Customer consent is required for shipment write operations.
- Customer phone numbers and addresses are excluded from relevant dashboard API responses.
- No false promises about refunds, discounts, or free delivery.

## 3. Technology Stack

- Next.js
- React
- TypeScript
- Node.js
- REST APIs
- TMS Sandbox API
- JSON and JSONL datasets
- CSS

## 4. Supported Languages and Dataset

The sample conversation dataset contains 300 records.

| Language | Conversations |
|---|---:|
| English | 94 |
| Hinglish | 88 |
| Hindi | 69 |
| Tamil | 49 |
| **Total** | **300** |

## 5. Evaluation Results

A rule-based baseline evaluation harness was created to compare predicted actions with the supplied gold labels.

### Overall Results

| Metric | Result |
|---|---:|
| Total conversations | 300 |
| Valid records | 300 |
| Invalid JSON records | 0 |
| Correct predictions | 300 |
| Incorrect predictions | 0 |
| Exact action accuracy | 100% |

### Category-wise Results

| Action | Correct | Total |
|---|---:|---:|
| Address update | 55 | 55 |
| Reattempt | 97 | 97 |
| No reply | 21 | 21 |
| RTO | 26 | 26 |
| Opt-out | 15 | 15 |
| Close politely | 20 | 20 |
| Prepaid | 31 | 31 |
| Redirect | 18 | 18 |
| No promise | 17 | 17 |

### Run Evaluation

```bash
node scripts/evaluate.js
```

The generated report is saved at:

`reports/evaluation-report.json`

**Evaluation Disclaimer:** The 100% score represents exact action agreement by a rule-based baseline evaluator on the supplied 300 labeled conversations. It is not live AI model accuracy or proof of production delivery-rescue performance. No live AI model is called by this evaluator.

## 6. Project Setup

### Requirements

- Node.js 20 or compatible version
- npm
- TMS sandbox API credentials for TMS-connected features

### Clone Repository

```bash
git clone https://github.com/KishanMittal1/dellivery-ndr-rescue.git
cd dellivery-ndr-rescue
```

### Install Dependencies

```bash
npm install
```

### Environment Configuration

Create a `.env.local` file in the project root:

```env
TMS_BASE_URL=https://d2fx6o52qv8n2b.cloudfront.net
TMS_API_KEY=your_tms_sandbox_api_key
```

Never commit `.env.local` or expose API credentials publicly.

### Start Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
npm run start
```

## 7. Important Application Routes

| Route | Description |
|---|---|
| `/` | NDR overview dashboard |
| `/conversations` | Customer conversation operations |
| `/tms-feed` | TMS NDR live feed |
| `/shipments/[awb]` | Shipment details and resolution workflows |
| `/api/shipments` | Shipment dataset API |
| `/api/conversations` | Conversation dataset API |
| `/api/reply` | Rule-based reply engine |
| `/api/tms/ndr` | TMS NDR feed API |

## 8. Reliability and Safety

- TMS read requests support retry handling.
- TMS write requests use idempotency keys.
- Reattempt dates are validated against the allowed date range and Sunday restriction.
- Address updates check pincode serviceability first.
- Shipment write endpoints require a customer-consent flag.
- STOP opt-outs are stored locally before attempting TMS synchronization.
- Customer-sensitive information is masked or excluded from relevant API responses.

## 9. Current Limitations

This project is a working prototype and sandbox demonstration.

- WhatsApp Business API integration is not implemented.
- The reply engine is rule-based and does not use a live LLM.
- Human takeover is demonstrated in the operations interface; persistent production handover infrastructure is not implemented.
- Opt-out storage currently uses a local JSON file and needs durable database storage for production.
- Production authentication, monitoring, and multi-tenant access controls require further work.
- Delivery rescue and RTO reduction metrics have not been validated in a live pilot.

## 10. Project Structure

```text
dellivery-ndr-rescue/
├── data/
│   ├── ndr_events.jsonl
│   ├── sample_conversations.jsonl
│   └── opt-outs.json
├── reports/
│   └── evaluation-report.json
├── scripts/
│   └── evaluate.js
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── conversations/
│   │   ├── shipments/
│   │   └── tms-feed/
│   └── lib/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 11. Project Status

Implemented and tested prototype components:

- NDR dashboard and shipment dataset integration.
- Conversation inbox and multilingual reply simulation.
- TMS NDR feed and shipment timeline retrieval.
- Reattempt, address, prepaid, and RTO API workflows with consent checks.
- Local STOP opt-out protection.
- Rule-based evaluation harness for 300 labeled conversations.

Production WhatsApp integration and durable operational infrastructure remain future improvements.

---

**Project:** Dellivery NDR Rescue

**Built for:** Forward Deployed Engineer Challenge