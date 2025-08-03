const { FusionSDK, NetworkEnum, getRandomBytes32, HashLock, PrivateKeyProviderConnector } = require("@1inch/fusion-sdk");
const { ethers } = require("hardhat");
require("dotenv").config();

/**
 * @title Order Creator - Creates 1inch Fusion+ Orders
 * @dev Simulates user creating cross-chain swap orders
 */
class OrderCreator {
  constructor() {
    this.initializeSDK();
  }

  async initializeSDK() {
    try {
      // Get signer for Ethereum
      this.signer = await ethers.getSigner();
      this.makerAddress = await this.signer.getAddress();

      // Create blockchain provider
      const blockchainProvider = new PrivateKeyProviderConnector(
        process.env.ETH_PRIVATE_KEY || "0x0000000000000000000000000000000000000000000000000000000000000001", // fallback
        ethers.provider
      );

      this.sdk = new FusionSDK({
        url: "https://api.1inch.dev/fusion-plus",
        authKey: process.env.INCH_API_KEY,
        blockchainProvider,
      });

      console.log("✅ Order Creator initialized");
      console.log("   Maker Address:", this.makerAddress);
      
    } catch (error) {
      console.error("❌ SDK initialization failed:", error.message);
    }
  }

  /**
   * Create a cross-chain swap order
   */
  async createCrossChainOrder(params) {
    console.log("🔄 Creating cross-chain swap order...");
    
    try {
      // 1. Get quote from 1inch
      const quoteParams = {
        srcChainId: NetworkEnum.ETHEREUM,
        dstChainId: NetworkEnum.GNOSIS, // Using Gnosis as proxy for Tron
        srcTokenAddress: params.srcToken || "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", // ETH
        dstTokenAddress: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", // Native token
        amount: params.amount || "1000000000000000000", // 1 ETH
        enableEstimate: true,
        walletAddress: this.makerAddress,
      };

      console.log("📊 Getting quote...");
      const quote = await this.sdk.getQuote(quoteParams);
      console.log("✅ Quote received");

      // 2. Generate secrets and hashlocks
      const secretsCount = quote.getPreset().secretsCount;
      console.log("🔐 Generating secrets (count:", secretsCount, ")");
      
      const secrets = Array.from({ length: secretsCount }).map(() => getRandomBytes32());
      const secretHashes = secrets.map(secret => HashLock.hashSecret(secret));

      // 3. Create hashlock
      const hashLock = secretsCount === 1 
        ? HashLock.forSingleFill(secrets[0])
        : HashLock.forMultipleFills(
            secretHashes.map((secretHash, i) => 
              ethers.solidityPackedKeccak256(
                ["uint64", "bytes32"],
                [i, secretHash.toString()]
              )
            )
          );

      // 4. Create order
      console.log("📝 Creating order...");
      const orderParams = {
        walletAddress: this.makerAddress,
        hashLock,
        secretHashes,
        fee: {
          takingFeeBps: 100, // 1%
          takingFeeReceiver: "0x0000000000000000000000000000000000000000",
        },
      };

      const order = await this.sdk.createOrder(quote, orderParams);
      
      console.log("✅ Order created successfully!");
      console.log("   Order Hash:", order.orderHash);
      console.log("   Secrets Count:", secretsCount);
      console.log("   Amount:", params.amount);
      
      return {
        order,
        secrets,
        secretHashes,
        quote,
      };
      
    } catch (error) {
      console.error("❌ Order creation failed:", error.message);
      throw error;
    }
  }

  /**
   * Create a simple ETH to TRX swap order
   */
  async createEthToTronOrder(amount = "1000000000000000000") {
    console.log("🔄 Creating ETH → TRX swap order...");
    
    return await this.createCrossChainOrder({
      srcToken: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", // ETH
      amount: amount,
      description: "ETH to TRX swap",
    });
  }

  /**
   * Create a simple TRX to ETH swap order
   */
  async createTronToEthOrder(amount = "1000000000000000000") {
    console.log("🔄 Creating TRX → ETH swap order...");
    
    return await this.createCrossChainOrder({
      srcToken: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", // TRX (proxy)
      amount: amount,
      description: "TRX to ETH swap",
    });
  }

  /**
   * Submit secret to complete swap
   */
  async submitSecret(orderHash, secret) {
    console.log("🔐 Submitting secret for order:", orderHash);
    
    try {
      await this.sdk.submitSecret(orderHash, secret);
      console.log("✅ Secret submitted successfully!");
    } catch (error) {
      console.error("❌ Secret submission failed:", error.message);
      throw error;
    }
  }

  /**
   * Get order status
   */
  async getOrderStatus(orderHash) {
    try {
      const status = await this.sdk.getOrderStatus(orderHash);
      console.log("📊 Order Status:", status);
      return status;
    } catch (error) {
      console.error("❌ Failed to get order status:", error.message);
      throw error;
    }
  }
}

// Export for use in other scripts
module.exports = OrderCreator;

// If run directly, create a test order
if (require.main === module) {
  const creator = new OrderCreator();
  
  creator.createEthToTronOrder()
    .then((result) => {
      console.log("\n🎉 Test order created!");
      console.log("Order Hash:", result.order.orderHash);
      console.log("Secrets:", result.secrets.map(s => s.toString()));
    })
    .catch(console.error);
} 