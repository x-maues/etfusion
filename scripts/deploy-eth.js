const hre = require("hardhat");
require("dotenv").config();

async function main() {
  console.log("🚀 Deploying Ethereum contracts to Sepolia...");

  // Get the contract factory
  const EthereumEscrowFactory = await hre.ethers.getContractFactory("EthereumEscrowFactory");
  
  // Deploy the factory
  console.log("📦 Deploying EthereumEscrowFactory...");
  const ethFactory = await EthereumEscrowFactory.deploy();
  await ethFactory.waitForDeployment();
  
  const factoryAddress = await ethFactory.getAddress();
  console.log("✅ EthereumEscrowFactory deployed to:", factoryAddress);
  
  // Get network info
  const network = await hre.ethers.provider.getNetwork();
  console.log("🌐 Network:", network.name, "(Chain ID:", network.chainId, ")");
  
  // Verify deployment
  const deployedFactory = await hre.ethers.getContractAt("EthereumEscrowFactory", factoryAddress);
  const owner = await deployedFactory.factoryOwner();
  console.log("👤 Factory owner:", owner);
  
  console.log("\n📋 Deployment Summary:");
  console.log("Contract: EthereumEscrowFactory");
  console.log("Address:", factoryAddress);
  console.log("Network: Sepolia");
  console.log("Owner:", owner);
  
  // Save deployment info
  const deploymentInfo = {
    network: "sepolia",
    contract: "EthereumEscrowFactory",
    address: factoryAddress,
    owner: owner,
    timestamp: new Date().toISOString(),
  };
  
  console.log("\n💾 Update your .env file with:");
  console.log(`ETH_FACTORY_ADDRESS=${factoryAddress}`);
  
  return deploymentInfo;
}

main()
  .then((deploymentInfo) => {
    console.log("\n🎉 Ethereum deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  }); 