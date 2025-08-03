const { ethers } = require("hardhat");
const TronWeb = require("tronweb");
const { FusionSDK, WebSocketApi, NetworkEnum } = require("@1inch/fusion-sdk");
require("dotenv").config();

/**
 * @title CrossChainResolver - Coordinates Ethereum and Tron Escrows
 * @dev The core relayer that manages cross-chain swaps between Ethereum and Tron
 */
class CrossChainResolver {
  constructor() {
    this.initializeEthereum();
    this.initializeTron();
    this.initializeFusionSDK();
  }

  /**
   * Initialize Ethereum connection using Hardhat
   */
  async initializeEthereum() {
    try {
      // Get Hardhat provider
      this.ethProvider = await ethers.provider;
      
      // Get signer
      this.ethSigner = await ethers.getSigner();
      this.ethAddress = await this.ethSigner.getAddress();
      
      console.log("✅ Ethereum initialized");
      console.log("   Address:", this.ethAddress);
      console.log("   Network:", (await this.ethProvider.getNetwork()).name);
      
      // Initialize Ethereum factory contract
      if (process.env.ETH_FACTORY_ADDRESS) {
        const factoryABI = require("../artifacts/contracts/ethereum/EthereumEscrowFactory.sol/EthereumEscrowFactory.json").abi;
        this.ethFactory = new ethers.Contract(
          process.env.ETH_FACTORY_ADDRESS,
          factoryABI,
          this.ethSigner
        );
        console.log("   Factory:", process.env.ETH_FACTORY_ADDRESS);
      } else {
        console.log("   ⚠️  ETH_FACTORY_ADDRESS not set in .env");
      }
      
    } catch (error) {
      console.error("❌ Ethereum initialization failed:", error.message);
    }
  }

  /**
   * Initialize Tron connection using TronWeb
   */
  async initializeTron() {
    try {
      // Initialize TronWeb
      this.tronWeb = new TronWeb({
        fullHost: process.env.NILE_RPC_URL || "https://nile.trongrid.io",
        privateKey: process.env.TRON_PRIVATE_KEY,
      });

      // Check connection
      const nodeInfo = await this.tronWeb.trx.getNodeInfo();
      console.log("✅ Tron initialized");
      console.log("   Network:", nodeInfo.configNodeInfo);
      
      // Get account info
      const account = await this.tronWeb.trx.getAccount();
      this.tronAddress = account.address;
      console.log("   Address:", this.tronAddress);
      console.log("   Balance:", this.tronWeb.fromSun(account.balance), "TRX");
      
      // Initialize Tron factory contract
      if (process.env.TRON_FACTORY_ADDRESS) {
        // You'll need to get the ABI from Tron compilation
        console.log("   Factory:", process.env.TRON_FACTORY_ADDRESS);
      } else {
        console.log("   ⚠️  TRON_FACTORY_ADDRESS not set in .env");
      }
      
    } catch (error) {
      console.error("❌ Tron initialization failed:", error.message);
    }
  }

  /**
   * Initialize 1inch Fusion SDK
   */
  async initializeFusionSDK() {
    try {
      // Initialize Fusion SDK
      this.fusionSDK = new FusionSDK({
        url: "https://api.1inch.dev/fusion-plus",
        authKey: process.env.INCH_API_KEY,
      });

      // Initialize WebSocket for order monitoring
      this.ws = new WebSocketApi({
        url: "wss://api.1inch.dev/fusion/ws",
        network: NetworkEnum.ETHEREUM,
        authKey: process.env.INCH_API_KEY,
      });

      console.log("✅ 1inch Fusion SDK initialized");
      
    } catch (error) {
      console.error("❌ Fusion SDK initialization failed:", error.message);
    }
  }

  /**
   * Create a cross-chain swap order
   */
  async createCrossChainOrder(params) {
    console.log("🔄 Creating cross-chain swap order...");
    
    try {
      // 1. Generate secrets and hashlocks
      const secrets = this.generateSecrets(params.secretsCount);
      const secretHashes = secrets.map(secret => this.hashSecret(secret));
      
      // 2. Deploy Ethereum escrow
      const ethEscrow = await this.deployEthEscrow({
        user: params.user,
        beneficiary: params.beneficiary,
        secretHash: secretHashes[0],
        timelock: params.timelock,
        token: params.ethToken,
        amount: params.ethAmount,
        orderHash: params.orderHash,
        fundingSource: 0, // msg.value
      });

      // 3. Deploy Tron escrow
      const tronEscrow = await this.deployTronEscrow({
        user: params.user,
        beneficiary: params.beneficiary,
        secretHash: secretHashes[0],
        timelock: params.timelock,
        token: params.tronToken,
        amount: params.tronAmount,
        orderHash: params.orderHash,
        fundingSource: 0, // msg.value
      });

      console.log("✅ Cross-chain order created:");
      console.log("   Ethereum Escrow:", ethEscrow);
      console.log("   Tron Escrow:", tronEscrow);
      
      return {
        orderHash: params.orderHash,
        ethEscrow,
        tronEscrow,
        secrets,
        secretHashes,
      };
      
    } catch (error) {
      console.error("❌ Failed to create cross-chain order:", error.message);
      throw error;
    }
  }

  /**
   * Deploy Ethereum escrow
   */
  async deployEthEscrow(params) {
    if (!this.ethFactory) {
      throw new Error("Ethereum factory not initialized");
    }

    console.log("🔒 Deploying Ethereum escrow...");
    
    const tx = await this.ethFactory.deployEscrow(
      params.user,
      params.beneficiary,
      params.secretHash,
      params.timelock,
      params.token,
      params.amount,
      params.orderHash,
      params.fundingSource,
      { value: params.amount }
    );

    const receipt = await tx.wait();
    const event = receipt.logs.find(log => 
      log.fragment && log.fragment.name === "EscrowDeployed"
    );
    
    if (event) {
      const escrowAddress = event.args.escrowAddress;
      console.log("   ✅ Deployed to:", escrowAddress);
      return escrowAddress;
    } else {
      throw new Error("Escrow deployment event not found");
    }
  }

  /**
   * Deploy Tron escrow
   */
  async deployTronEscrow(params) {
    if (!this.tronWeb) {
      throw new Error("Tron not initialized");
    }

    console.log("🔒 Deploying Tron escrow...");
    
    // This is a placeholder - you'll need actual ABI/bytecode
    console.log("   ⚠️  Tron deployment placeholder - need ABI/bytecode");
    return "TRON_ESCROW_PLACEHOLDER";
  }

  /**
   * Execute cross-chain swap
   */
  async executeSwap(orderHash, secret) {
    console.log("🚀 Executing cross-chain swap...");
    
    try {
      // 1. Submit secret to Ethereum escrow
      await this.submitSecretToEth(orderHash, secret);
      
      // 2. Submit secret to Tron escrow
      await this.submitSecretToTron(orderHash, secret);
      
      console.log("✅ Cross-chain swap executed successfully!");
      
    } catch (error) {
      console.error("❌ Swap execution failed:", error.message);
      throw error;
    }
  }

  /**
   * Submit secret to Ethereum escrow
   */
  async submitSecretToEth(orderHash, secret) {
    console.log("🔐 Submitting secret to Ethereum escrow...");
    
    // Get escrow address from factory
    const escrowAddress = await this.ethFactory.getEscrow(orderHash);
    
    // Get escrow contract
    const escrowABI = require("../artifacts/contracts/ethereum/EthereumEscrow.sol/EthereumEscrow.json").abi;
    const escrow = new ethers.Contract(escrowAddress, escrowABI, this.ethSigner);
    
    // Submit secret
    const tx = await escrow.withdraw(secret, 0); // 0 = withdraw all
    await tx.wait();
    
    console.log("   ✅ Secret submitted to Ethereum");
  }

  /**
   * Submit secret to Tron escrow
   */
  async submitSecretToTron(orderHash, secret) {
    console.log("🔐 Submitting secret to Tron escrow...");
    
    // Placeholder - you'll need actual Tron contract interaction
    console.log("   ⚠️  Tron secret submission placeholder");
  }

  /**
   * Generate random secrets
   */
  generateSecrets(count) {
    const secrets = [];
    for (let i = 0; i < count; i++) {
      secrets.push(ethers.randomBytes(32));
    }
    return secrets;
  }

  /**
   * Hash secret using SHA-256
   */
  hashSecret(secret) {
    return ethers.sha256(secret);
  }

  /**
   * Start monitoring for orders
   */
  async startMonitoring() {
    console.log("👀 Starting order monitoring...");
    
    if (this.ws) {
      this.ws.order.onOrderCreated((data) => {
        console.log("📦 New order received:", data.orderHash);
        this.handleNewOrder(data);
      });
      
      console.log("✅ Order monitoring started");
    } else {
      console.log("❌ WebSocket not initialized");
    }
  }

  /**
   * Handle new order from 1inch
   */
  async handleNewOrder(data) {
    console.log("🔄 Processing new order:", data.orderHash);
    
    // Parse order data and create cross-chain swap
    const orderData = this.parseOrderData(data);
    await this.createCrossChainOrder(orderData);
  }

  /**
   * Parse order data from 1inch
   */
  parseOrderData(data) {
    return {
      user: data.order.maker,
      beneficiary: this.ethAddress, // Resolver address
      secretsCount: data.secretHashes.length,
      timelock: Math.floor(Date.now() / 1000) + 3600, // 1 hour
      ethToken: "0x0000000000000000000000000000000000000000", // ETH
      ethAmount: "1000000000000000000", // 1 ETH
      tronToken: "0x0000000000000000000000000000000000000000", // TRX
      tronAmount: "1000000", // 1 TRX
      orderHash: data.orderHash,
    };
  }
}

// Export for use in other scripts
module.exports = CrossChainResolver;

// If run directly, start the resolver
if (require.main === module) {
  const resolver = new CrossChainResolver();
  
  resolver.startMonitoring().catch(console.error);
  
  console.log("🚀 Cross-chain resolver started!");
  console.log("Press Ctrl+C to stop");
} 