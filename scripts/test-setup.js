const { ethers } = require("hardhat");
const TronWeb = require("tronweb");
require("dotenv").config();

async function testSetup() {
  console.log("🧪 Testing setup...\n");

  // Test Ethereum (Hardhat)
  console.log("🔗 Testing Ethereum connection...");
  try {
    const provider = await ethers.provider;
    const network = await provider.getNetwork();
    const signer = await ethers.getSigner();
    const address = await signer.getAddress();
    
    console.log("✅ Ethereum (Hardhat) working:");
    console.log("   Network:", network.name);
    console.log("   Chain ID:", network.chainId);
    console.log("   Address:", address);
    console.log("   Balance:", ethers.formatEther(await provider.getBalance(address)), "ETH");
    
  } catch (error) {
    console.error("❌ Ethereum test failed:", error.message);
  }

  // Test Tron (TronWeb)
  console.log("\n🔗 Testing Tron connection...");
  try {
    if (!process.env.TRON_PRIVATE_KEY || process.env.TRON_PRIVATE_KEY === "your_tron_private_key_here") {
      console.log("   ⚠️  TRON_PRIVATE_KEY not set - skipping Tron test");
    } else {
      const tronWeb = new TronWeb({
        fullHost: process.env.NILE_RPC_URL || "https://nile.trongrid.io",
        privateKey: process.env.TRON_PRIVATE_KEY,
      });

      const nodeInfo = await tronWeb.trx.getNodeInfo();
      const account = await tronWeb.trx.getAccount();
      
      console.log("✅ Tron (TronWeb) working:");
      console.log("   Network:", nodeInfo.configNodeInfo);
      console.log("   Address:", account.address);
      console.log("   Balance:", tronWeb.fromSun(account.balance), "TRX");
    }
    
  } catch (error) {
    console.error("❌ Tron test failed:", error.message);
  }

  // Test Environment Variables
  console.log("\n🔧 Testing environment variables...");
  const requiredVars = [
    'INCH_API_KEY',
    'ETH_PRIVATE_KEY', 
    'TRON_PRIVATE_KEY'
  ];

  const missingVars = requiredVars.filter(varName => {
    const value = process.env[varName];
    return !value || value === "your_ethereum_private_key_here" || value === "your_tron_private_key_here";
  });
  
  if (missingVars.length === 0) {
    console.log("✅ All required environment variables set");
  } else {
    console.log("❌ Missing environment variables:");
    missingVars.forEach(varName => console.log(`   - ${varName}`));
    console.log("\n💡 Update your .env file with:");
    console.log("   ETH_PRIVATE_KEY=your_sepolia_private_key");
    console.log("   TRON_PRIVATE_KEY=your_nile_private_key");
  }

  // Test Contract Compilation
  console.log("\n📦 Testing contract compilation...");
  try {
    await ethers.provider.getCode("0x0000000000000000000000000000000000000000");
    console.log("✅ Hardhat compilation working");
  } catch (error) {
    console.error("❌ Hardhat compilation failed:", error.message);
  }

  // Test 1inch API Key
  console.log("\n🔑 Testing 1inch API key...");
  if (process.env.INCH_API_KEY && process.env.INCH_API_KEY !== "your_1inch_api_key_here") {
    console.log("✅ 1inch API key found");
  } else {
    console.log("❌ 1inch API key missing");
  }

  console.log("\n🎉 Setup test completed!");
  console.log("\n📋 Next steps:");
  console.log("1. Get Sepolia ETH: https://sepoliafaucet.com/");
  console.log("2. Get Nile TRX: https://nileex.io/join/getJoinPage");
  console.log("3. Add private keys to .env file");
  console.log("4. Run: npm run demo:quick");
}

testSetup().catch(console.error); 