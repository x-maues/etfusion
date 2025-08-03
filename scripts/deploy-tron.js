const TronWeb = require("tronweb");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

async function main() {
  console.log("Deploying Tron contracts to Nile testnet...");

  // Initialize TronWeb
  const tronWeb = new TronWeb({
    fullHost: process.env.NILE_RPC_URL || "https://nile.trongrid.io",
    privateKey: process.env.TRON_PRIVATE_KEY,
  });

  // Check connection
  try {
    const nodeInfo = await tronWeb.trx.getNodeInfo();
    console.log("Connected to Tron network:", nodeInfo.configNodeInfo);
  } catch (error) {
    console.error("Failed to connect to Tron network:", error.message);
    process.exit(1);
  }

  // Get account info
  const account = await tronWeb.trx.getAccount();
  console.log("Deploying from address:", account.address);
  console.log("Balance:", tronWeb.fromSun(account.balance), "TRX");

  // Read compiled contract
  const contractPath = path.join(__dirname, "../artifacts/contracts/tron/TronEscrowFactory.sol/TronEscrowFactory.json");
  
  if (!fs.existsSync(contractPath)) {
    console.error("Contract not compiled. Run: npm run compile");
    process.exit(1);
  }

  const contractData = JSON.parse(fs.readFileSync(contractPath, "utf8"));
  const contractABI = contractData.abi;
  const contractBytecode = contractData.bytecode;

  try {
    // Deploy the factory
    const factory = await tronWeb.contract().new({
      abi: contractABI,
      bytecode: contractBytecode,
      feeLimit: 1000000000, // 1000 TRX
      callValue: 0,
      parameters: [],
    });

    console.log("TronEscrowFactory deployed to:", factory.address);
    
    console.log("\nDeployment Summary:");
    console.log("Contract: TronEscrowFactory");
    console.log("Address:", factory.address);
    console.log("Network: Nile Testnet");
    console.log("Deployer:", account.address);
    
    console.log("\nUpdate your .env file with:");
    console.log(`TRON_FACTORY_ADDRESS=${factory.address}`);
    
    return {
      network: "nile",
      contract: "TronEscrowFactory", 
      address: factory.address,
      deployer: account.address,
      timestamp: new Date().toISOString(),
    };

  } catch (error) {
    console.error("Tron deployment failed:", error.message);
    process.exit(1);
  }
}

main()
  .then((deploymentInfo) => {
    console.log("Tron deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  }); 