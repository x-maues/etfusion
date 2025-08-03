const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Ethereum Escrow System", function () {
  let ethFactory, ethEscrow;
  let owner, user, beneficiary;
  let secret, secretHash, timelock, orderHash;

  beforeEach(async function () {
    [owner, user, beneficiary] = await ethers.getSigners();
    
    // Deploy factory
    const EthereumEscrowFactory = await ethers.getContractFactory("EthereumEscrowFactory");
    ethFactory = await EthereumEscrowFactory.deploy();
    
    // Generate test data
    secret = ethers.randomBytes(32);
    secretHash = ethers.sha256(secret);
    timelock = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    orderHash = ethers.randomBytes(32);
  });

  describe("Factory Deployment", function () {
    it("Should deploy factory successfully", async function () {
      expect(await ethFactory.getAddress()).to.be.properAddress;
      expect(await ethFactory.factoryOwner()).to.equal(owner.address);
    });

    it("Should have zero escrows initially", async function () {
      expect(await ethFactory.getEscrowCount()).to.equal(0);
    });
  });

  describe("Escrow Deployment", function () {
    it("Should deploy escrow successfully", async function () {
      const amount = ethers.parseEther("1");
      
      const tx = await ethFactory.deployEscrow(
        user.address,
        beneficiary.address,
        secretHash,
        timelock,
        ethers.ZeroAddress, // ETH
        amount,
        orderHash,
        0, // fundingSource: msg.value
        { value: amount }
      );

      const receipt = await tx.wait();
      const event = receipt.logs.find(log => 
        log.fragment && log.fragment.name === "EscrowDeployed"
      );
      
      expect(event).to.not.be.undefined;
      const escrowAddress = event.args.escrowAddress;
      
      // Verify escrow was created
      expect(await ethFactory.getEscrow(orderHash)).to.equal(escrowAddress);
      expect(await ethFactory.getEscrowCount()).to.equal(1);
    });

    it("Should track user orders", async function () {
      const amount = ethers.parseEther("1");
      
      await ethFactory.deployEscrow(
        user.address,
        beneficiary.address,
        secretHash,
        timelock,
        ethers.ZeroAddress,
        amount,
        orderHash,
        0,
        { value: amount }
      );

      const userOrders = await ethFactory.getUserOrders(user.address);
      expect(userOrders).to.include(orderHash);
    });
  });

  describe("Escrow Functionality", function () {
    beforeEach(async function () {
      const amount = ethers.parseEther("1");
      
      const tx = await ethFactory.deployEscrow(
        user.address,
        beneficiary.address,
        secretHash,
        timelock,
        ethers.ZeroAddress,
        amount,
        orderHash,
        0,
        { value: amount }
      );

      const receipt = await tx.wait();
      const event = receipt.logs.find(log => 
        log.fragment && log.fragment.name === "EscrowDeployed"
      );
      
      const escrowAddress = event.args.escrowAddress;
      ethEscrow = await ethers.getContractAt("EthereumEscrow", escrowAddress);
    });

    it("Should allow withdrawal with correct secret", async function () {
      const initialBalance = await ethers.provider.getBalance(beneficiary.address);
      
      await ethEscrow.connect(beneficiary).withdraw(secret, 0);
      
      const finalBalance = await ethers.provider.getBalance(beneficiary.address);
      expect(finalBalance).to.be.gt(initialBalance);
    });

    it("Should prevent withdrawal with wrong secret", async function () {
      const wrongSecret = ethers.randomBytes(32);
      
      await expect(
        ethEscrow.connect(beneficiary).withdraw(wrongSecret, 0)
      ).to.be.revertedWith("Invalid secret");
    });

    it("Should prevent withdrawal after timelock", async function () {
      // Fast forward time
      await ethers.provider.send("evm_increaseTime", [3601]);
      await ethers.provider.send("evm_mine");
      
      await expect(
        ethEscrow.connect(beneficiary).withdraw(secret, 0)
      ).to.be.revertedWith("Timelock expired");
    });

    it("Should allow cancellation after timelock", async function () {
      // Fast forward time
      await ethers.provider.send("evm_increaseTime", [3601]);
      await ethers.provider.send("evm_mine");
      
      const initialBalance = await ethers.provider.getBalance(user.address);
      
      await ethEscrow.connect(user).cancel();
      
      const finalBalance = await ethers.provider.getBalance(user.address);
      expect(finalBalance).to.be.gt(initialBalance);
    });

    it("Should prevent cancellation before timelock", async function () {
      await expect(
        ethEscrow.connect(user).cancel()
      ).to.be.revertedWith("Timelock not expired");
    });
  });

  describe("Status Functions", function () {
    beforeEach(async function () {
      const amount = ethers.parseEther("1");
      
      const tx = await ethFactory.deployEscrow(
        user.address,
        beneficiary.address,
        secretHash,
        timelock,
        ethers.ZeroAddress,
        amount,
        orderHash,
        0,
        { value: amount }
      );

      const receipt = await tx.wait();
      const event = receipt.logs.find(log => 
        log.fragment && log.fragment.name === "EscrowDeployed"
      );
      
      const escrowAddress = event.args.escrowAddress;
      ethEscrow = await ethers.getContractAt("EthereumEscrow", escrowAddress);
    });

    it("Should return correct status", async function () {
      const status = await ethEscrow.getStatus();
      
      expect(status[0]).to.equal(ethers.parseEther("1")); // totalAmount
      expect(status[1]).to.equal(0); // withdrawnAmount
      expect(status[2]).to.equal(ethers.parseEther("1")); // remainingAmount
      expect(status[3]).to.be.false; // isExpired
      expect(status[4]).to.be.gt(0); // timeRemaining
      expect(status[5]).to.equal(user.address); // user
      expect(status[6]).to.equal(beneficiary.address); // beneficiary
      expect(status[7]).to.equal(orderHash); // orderHash
    });

    it("Should verify secrets correctly", async function () {
      expect(await ethEscrow.verifySecret(secret)).to.be.true;
      expect(await ethEscrow.verifySecret(ethers.randomBytes(32))).to.be.false;
    });
  });
}); 