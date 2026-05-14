# 🛡️ TicketShield

> **Blockchain-based Event Ticketing System**

TicketShield is a decentralized event ticketing platform designed with security, transparency, and user experience in mind. It uses React for an intuitive interface, Solidity smart contracts for immutable ticketing on the blockchain, and MongoDB for robust data storage.

## 🗂️ Project Structure

```text
ticketshield/
├── frontend/          # React + Vite + TypeScript + Tailwind
│   ├── src/           # React components, pages, hooks, integrations
│   ├── public/        # Static assets
│   ├── index.html     # Entry HTML
│   ├── package.json   # Frontend dependencies
│   └── vite.config.ts # Vite configuration
│
├── backend/           # Smart contracts + MongoDB API
│   ├── contracts/     # Solidity smart contracts
│   ├── scripts/       # Deployment & test scripts
│   ├── deployments/   # Deployment records
│   ├── hardhat.config.cjs
│   └── package.json   # Backend dependencies
│
├── package.json       # Root orchestrator
└── README.md
```

## 🚀 Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

Ensure you have the following installed:
- **Node.js**: (v18 or higher)
- **npm**: Node package manager

### 🛠️ Installation

1. **Clone the repository** (if you haven't already):
   ```bash
   git clone <repository-url>
   cd TicketShield
   ```

2. **Install all dependencies** (This will install packages for both the frontend and backend):
   ```bash
   npm run install:all
   ```

### 💻 Running the Application

**1. Smart Contracts (Backend)**

Navigate to the backend directory to compile and deploy the smart contracts. You can deploy it to a local network like Ganache or a testnet like Sepolia.

```bash
cd backend
npm run compile            # Compile the smart contracts
npm run deploy             # Deploy to the default network (localhost)
# Alternatively, deploy to specific networks:
npm run deploy:ganache     # Deploy to local Ganache network
npm run deploy:sepolia     # Deploy to Sepolia testnet
```

**2. Start the Frontend Development Server**

From the root directory, start up the frontend React application.

```bash
npm run dev
```

The application should now be accessible, typically at `http://localhost:5173`.

### 📜 Available Commands

#### Root Directory
- `npm run install:all` - Install dependencies in both `frontend` and `backend`.
- `npm run dev` - Start the frontend application.
- `npm run compile` - Compile smart contracts in `backend`.
- `npm run deploy` - Deploy smart contracts in `backend`.

#### Frontend
- `npm run dev` - Start the development server.
- `npm run build` - Create a production build.
- `npm run lint` - Run ESLint to find and fix issues.
- `npm run test` - Run tests.

#### Backend
- `npm run compile` - Compile your contracts.
- `npm run deploy` - Deploy contracts.
- `npm run deploy:ganache` - Deploy to Ganache.
- `npm run deploy:sepolia` - Deploy to Sepolia.
- `npm run test` - Run contract tests using Chai and Mocha.
- `npm run update-abi` - Update ABI definitions in the frontend to match newly compiled contracts.

## 🧰 Tech Stack

**Frontend**
- React 18
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Framer Motion

**Blockchain**
- Solidity
- Hardhat
- ethers.js

**Database**
- MongoDB

**State Management**
- TanStack React Query

---
Built with ❤️ for a more secure ticketing experience.
