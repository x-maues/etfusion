1inch
$500,000

1inch.io
1inch
Open page →
About
1inch provides a suite of powerful tools that enable developers to build smooth DeFi experiences on Ethereum, Ethereum L2s, and beyond. Hackers can utilize our open-source SDKs, smart contract protocols, and robust APIs to build onchain applications. In this hackathon, we are giving builders three distinct challenges:
* Build applications with extensive use of 1inch API
* Extend our Limit Order protocol with creative trading strategies for users
* Expand the reach of 1inch Cross-chain Swap (Fusion+) to one of the following EVM and non-EVM chains: Sui, Aptos, Bitcoin/Bitcoin cash/Doge/Litecoin, Tron, Ton, Monad, Near, Starknet, Cardano, Stellar, XRP Ledger, ICP, Tezos, Polkadot, EOS, or Cosmos.

Extend Fusion+ to Tron ⸺ $32,000
9Click if you're building on this track
🥇
1st place
$12,000
🥈
2nd place
$7,500
🥉
3rd place
$5,000
🏅
4th place
$4,000
🏅
5th place
$3,500
Build a novel extension for 1inch Cross-chain Swap (Fusion+) that enables swaps between Ethereum and Tron.
Qualification Requirements
Requirements:
- Preserve hashlock and timelock functionality for the non-EVM implementation
- Swap functionality should be bidirectional (swaps should be possible to and from Ethereum)
- Onchain (mainnet/L2 or testnet) execution of token transfers should be presented during the final demo (EVM testnets will require the deployment of Limit Order Protocol contracts)
Stretch goals (not hard requirements):
- UI
- Enable partial fills

1inch Hackathon: Ethereum-Tron Cross-Chain Swap for Fusion+

This project extends 1inch's Fusion+ to enable bidirectional token swaps between Ethereum and Tron, preserving hashlock and timelock functionality for secure, atomic swaps. It integrates with 1inch’s APIs and Limit Order Protocol, using escrow mechanisms on both chains to facilitate swaps like ETH (Ethereum) to TRX (Tron) and vice versa.


1inch
$500,000

1inch.io
1inch
Open page →
About
1inch provides a suite of powerful tools that enable developers to build smooth DeFi experiences on Ethereum, Ethereum L2s, and beyond. Hackers can utilize our open-source SDKs, smart contract protocols, and robust APIs to build onchain applications. In this hackathon, we are giving builders three distinct challenges:
* Build applications with extensive use of 1inch API
* Extend our Limit Order protocol with creative trading strategies for users
* Expand the reach of 1inch Cross-chain Swap (Fusion+) to one of the following EVM and non-EVM chains: Sui, Aptos, Bitcoin/Bitcoin cash/Doge/Litecoin, Tron, Ton, Monad, Near, Starknet, Cardano, Stellar, XRP Ledger, ICP, Tezos, Polkadot, EOS, or Cosmos.


Custom Escrow Contract Suffices:

The hackathon requires extending Fusion+ to Tron with hashlock and timelock functionality for the non-EVM implementation. A custom Hashed Timelock Contract (HTLC), like TronEscrow.sol, fulfills this by locking TRX (or TRC-20 tokens) with a hashlock (SHA-256) and timelock, ensuring atomic swaps.
The escrow contract handles the Tron-side asset locking and release, complementing the Ethereum-side LOP managed by the Fusion+ SDK.


Fusion+ SDK Role:

The Fusion+ SDK (@1inch/cross-chain-sdk) is used to create, sign, and broadcast orders on Ethereum, leveraging the existing 1inch LOP for escrow and settlement.
For Tron, the SDK’s role is limited to order creation and secret submission (submitSecret). The resolver script bridges the gap by deploying and interacting with the Tron escrow contract.


Hackathon Requirements:

Hashlock/Timelock: The TronEscrow.sol contract provides this on Tron, mirroring the LOP’s hashlock predicate on Ethereum.
Bidirectional Swaps: The SDK handles Ethereum ↔ Tron swaps, with the resolver managing Tron escrow deployment for both directions.
Onchain Execution: The LOP handles Ethereum transactions, and TronEscrow handles Tron transactions, both verifiable on testnets.
Partial Fills: Supported via Merkle tree secrets in the SDK and resolver logic, without needing LOP on Tron.




Role of Each Component

1inch Fusion+ SDK:

Used on Ethereum (Sepolia) to create orders (createOrder), fetch quotes (getQuote), monitor orders (getActiveOrders), and submit secrets (submitSecret).
Interacts with the 1inch LOP, which is already deployed on Sepolia, to manage Ethereum-side escrow and settlement.
Handles partial fills using Merkle tree secrets (HashLock.forMultipleFills).


TronEscrow.sol:

A custom HTLC contract deployed on Tron’s Nile testnet.
Locks TRX (or TRC-20 tokens) with a hashlock and timelock, allowing atomic swaps.
Supports withdraw (with secret) and cancel (post-timelock) functions.
Ensures Tron-side security and compliance with Fusion+’s atomic swap mechanism.


Resolver Script (resolver.js):

Monitors Fusion+ orders via WebSocket (onOrderCreated).
Deploys TronEscrow for each order, matching the hashlock/timelock.
Submits secrets to both 1inch (via SDK) and Tron (via TronEscrow.withdraw).
Handles partial fills by tracking fill progress and submitting appropriate secrets.


Create Order Script (createOrder.js):

Simulates the maker creating a Fusion+ order programmatically.
Generates secrets and hashlocks for single or partial fills.
Broadcasts the order to 1inch’s API, triggering the resolver.




Clarification on Deployment

Ethereum (Sepolia):

No Deployment Needed: The 1inch LOP is already deployed by 1inch on Sepolia. The Fusion+ SDK interacts with it directly.
Your Role: Use the SDK to create and manage orders, as shown in createOrder.js and resolver.js.


Tron (Nile):

Deploy TronEscrow.sol: You must deploy this contract once on Nile using deployTronEscrow.js. For each swap, the resolver deploys a new instance of TronEscrow to lock TRX (or TRC-20 tokens) specific to that order.
Why Instance per Swap: Fusion+’s atomic swap model requires a unique escrow per order to ensure the hashlock and timelock are order-specific. Deploying one contract instance per swap avoids conflicts and simplifies secret management.





Solidity contract deployed on Ethereum (Sepolia testnet).



Locks source tokens (e.g., ETH or ERC-20) with a hashlock (SHA-256 hash of a secret) and timelock (block timestamp deadline).



Allows resolver to claim tokens with the secret or user to cancel after timelock.



1inch Limit Order Protocol:





Pre-deployed contracts for creating and executing intent-based swap orders.



1inch Swap API:





Fetches price quotes, submits swap intents, and provides token metadata.

Tron Side





Tron Escrow Contract:





Solidity-like contract (Tron supports Solidity) deployed on Tron (Nile testnet).



Locks destination tokens (e.g., TRX or TRC-20) with the same hashlock and timelock.



Supports secret-based withdrawal or cancellation.



Tron API Integration:





Uses Tron’s APIs (e.g., Trongrid) for transaction execution and contract interaction.

Off-Chain





Resolver Script:





Node.js script to monitor 1inch orders, deploy escrows, reveal secrets, and execute swaps.



User Interface (Optional):





React app with Tailwind CSS for initiating swaps and displaying status.

Architecture

The system enables bidirectional swaps (e.g., ETH ↔ TRX) using an intent-based, atomic swap protocol with hashlocks and timelocks.





User Initiates Swap:





Signs an intent via 1inch Swap API (e.g., “Swap 1 ETH for 1000 TRX”).



Specifies hashlock (hash of a secret) and timelock (e.g., 1 hour).



Resolver Processes Order:





Detects order via 1inch Limit Order Protocol.



Deploys EscrowSrc on Ethereum, locking 1 ETH.



Deploys escrow contract on Tron, locking 1000 TRX.



Swap Execution:





Resolver reveals secret on Ethereum to claim 1000 TRX from Tron escrow.



User (or resolver) reveals secret on Tron to claim 1 ETH from Ethereum escrow.



Swaps are atomic: both complete, or funds are refunded after timelock.



Fallback:





Timelock triggers cancellation if swap fails, returning funds to owners.

Diagram

User → 1inch API → Limit Order Protocol
       ↓                       ↓
EscrowSrc (Ethereum) ← Resolver → Escrow (Tron)
       ↕                       ↕
     Secret                 Secret
       ↕                       ↕
    Tokens                 Tokens

How It Works





Order Creation:





User signs swap intent via UI or 1inch API, specifying tokens, amounts, hashlock, and timelock.



Escrow Deployment:





Resolver deploys EscrowSrc on Ethereum and escrow contract on Tron, locking tokens.



Secret Revelation:





Resolver reveals secret on one chain, triggering token release.



Secret is relayed (via resolver or off-chain communication) to the other chain.



Completion or Cancellation:





Swap completes if secrets match; otherwise, timelock refunds tokens.



Onchain Verification:





Token transfers are executed onchain, visible via Sepolia (Ethereum) and Nile (Tron) block explorers.

Detailed Component Requirements

Ethereum Side





Tools:





Solidity 0.8.x, Hardhat, Ethers.js.



1inch SDK (https://docs.1inch.io/docs/sdks).



Setup:





Deploy Limit Order Protocol contracts on Sepolia (use 1inch GitHub: https://github.com/1inch/limit-order-protocol).



Write EscrowSrc contract (adapt from https://github.com/1inch/cross-chain-swap). Example:

 ```solidity pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract EscrowSrc { address public user; address public resolver; bytes32 public secretHash; uint256 public timelock; IERC20 public token; uint256 public amount;

constructor(address _user, address _resolver, bytes32 _secretHash, uint256 _timelock, IERC20 _token, uint256 _amount) {
    user = _user;
    resolver = _resolver;
    secretHash = _secretHash;
    timelock = _timelock;
    token = _token;
    amount = _amount;
}

function withdraw(bytes32 _secret) external {
    require(sha256(abi.encodePacked(_secret)) == secretHash, "Invalid secret");
    require(block.timestamp < timelock, "Timelock expired");
    token.transfer(resolver, amount);
}

function cancel() external {
    require(block.timestamp >= timelock, "Timelock not expired");
    token.transfer(user, amount);
}

}


- **Dependencies**:
  - OpenZeppelin contracts (IERC20).
  - Sepolia testnet ETH (faucet: https://sepoliafaucet.com/).

### Tron Side
- **Tools**:
  - Solidity (Tron supports Solidity), TronBox, TronWeb.
- **Setup**:
  - Write escrow contract for Tron (similar to Ethereum’s EscrowSrc). Example:

<xaiArtifact artifact_id="a894d046-ada3-4647-9797-4c0a39d102fa" artifact_version_id="16f51242-6dcd-49c2-bf2c-4416f37e44b1" title="TronEscrow.sol" contentType="text/solidity">
```solidity
pragma solidity ^0.8.0;

contract TronEscrow {
    address public user;
    address public resolver;
    bytes32 public secretHash;
    uint256 public timelock;
    address public token; // TRC-20 token (or 0x0 for TRX)
    uint256 public amount;

    constructor(address _user, address _resolver, bytes32 _secretHash, uint256 _timelock, address _token, uint256 _amount) {
        user = _user;
        resolver = _resolver;
        secretHash = _secretHash;
        timelock = _timelock;
        token = _token;
        amount = _amount;
    }

    function withdraw(bytes32 _secret) external {
        require(sha256(abi.encodePacked(_secret)) == secretHash, "Invalid secret");
        require(block.timestamp < timelock, "Timelock expired");
        if (token == address(0)) {
            payable(resolver).transfer(amount);
        } else {
            // Call TRC-20 transfer
            (bool success,) = token.call(abi.encodeWithSignature("transfer(address,uint256)", resolver, amount));
            require(success, "Transfer failed");
        }
    }

    function cancel() external {
        require(block.timestamp >= timelock, "Timelock not expired");
        if (token == address(0)) {
            payable(user).transfer(amount);
        } else {
            (bool success,) = token.call(abi.encodeWithSignature("transfer(address,uint256)", user, amount));
            require(success, "Transfer failed");
        }
    }
}





Deploy contract on Nile testnet using TronBox.



Use TronWeb to interact with the contract (https://developers.tron.network/docs/tronweb).



Dependencies:





TronBox (https://developers.tron.network/docs/tron-box).



Nile testnet TRX (faucet: https://developers.tron.network/docs/nile-testnet).



Trongrid API (https://developers.tron.network/docs/trongrid).

Off-Chain Resolver





Tools:





Node.js 18.x, Web3.js (Ethereum), TronWeb (Tron).



Setup:





Monitor 1inch orders via Limit Order Protocol API.



Deploy EscrowSrc (Ethereum) and escrow contract (Tron).



Reveal secrets on both chains to complete swaps.



Handle failures with cancellation logic.



Dependencies:





Axios for API calls, crypto for SHA-256 hashing.



1inch SDK for order monitoring.

User Interface (Optional)





Tools:





React 18.x, Tailwind CSS, 1inch SDK, TronWeb.



Setup:





Create input form for swap details (e.g., ETH to TRX).



Integrate 1inch Swap API for quotes and TronWeb for Tron transactions.



Display swap status (e.g., “Swap initiated”).



Dependencies:





CDN-hosted React (https://cdn.jsdelivr.net/npm/react).



Tailwind CSS (https://cdn.tailwindcss.com).

Getting It Working





Setup Environment:





Install Hardhat, TronBox, Node.js.



Clone 1inch repos (https://github.com/1inch/limit-order-protocol, https://github.com/1inch/cross-chain-swap).



Deploy Ethereum Components:





Deploy Limit Order Protocol on Sepolia.



Deploy EscrowSrc contract.



Deploy Tron Components:





Deploy escrow contract on Nile using TronBox.



Configure TronWeb for contract interaction.



Run Resolver:





Start Node.js script to monitor orders and process swaps.



Test Swaps:





Initiate swap (e.g., 1 ETH → 1000 TRX) via API or UI.



Verify onchain transfers (Sepolia and Nile block explorers).



Test secret revelation and timelock cancellation.



Build UI (Optional):





Deploy React app locally or on Vercel.



Test user-initiated swaps.



Document and Demo:





Update README with setup and usage.



Record demo video showing live swap and onchain proof (use block explorers).

Resources





1inch Docs: https://docs.1inch.io/



Fusion+ Blog: https://blog.1inch.io/1inch-introduces-fusion-a-new-standard-for-cross-chain-swaps/



Limit Order Protocol: https://github.com/1inch/limit-order-protocol



Cross-Chain Swap: https://github.com/1inch/cross-chain-swap



Tron Docs: https://developers.tron.network/



TronBox: https://developers.tron.network/docs/tron-box



Trongrid API: https://developers.tron.network/docs/trongrid



ETHGlobal Hackathon: https://ethglobal.com/events/unite