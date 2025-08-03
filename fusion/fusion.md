Overview
Fusion+ (intent-based atomic cross-chain swaps)
Fusion+ provides a quick and easy way to exchange assets across different blockchains by utilizing resolvers to handle the entire process. This approach significantly simplifies the user experience compared to traditional atomic swaps, where both parties must be actively involved. The system still employs escrow and hash time locks to ensure security, but the resolver manages everything, including locating the best rate through a gas-sensitive Dutch auction.

By integrating Fusion+ into your project, your users will have a smoother, highly secure, and more intuitive cross-chain transaction experience. This integration eliminates the need for intermediaries, making cross-chain transactions more efficient and user-friendly.

Read the 1inch Fusion+ whitepaper

Key benefits
Ultimate cross-chain interoperability: swap thousands of assets across all supported chains.
White-glove user experience: once the maker signs the Fusion order, the resolver handles all operations, streamlining the entire experience.
Best rates on the market: the Dutch auction system ensures you receive the best possible rates as resolvers compete to execute the order.
Increased reliability: resolvers step in to complete the transaction if needed, ensuring the swap is finalized securely.
Robust security: the use of hashlocks, timelocks, and KYC-compliant resolvers ensures a secure and compliant swap process.
Supported networks
Ethereum Mainnet
Arbitrum
Avalanche
BNB Chain
Gnosis
Sonic
Optimism
Polygon
Base
Unichain


Introduction
1inch Fusion+ (intent-based atomic cross-chain swaps)
info
For a comprehensive technical overview, refer to the 1inch Fusion+ whitepaper.

The 1inch Fusion+ API is a powerful solution for secure and efficient cross-chain swaps in DeFi that uses a creative architecture of Dutch auctions and automated recovery, all without relying on a single centralized custodian.

Phases of a Fusion+ swap
The process typically involves two main participants: the maker, who initiates the swap, and the resolver, who completes it; and has three phases. However, if any problems arise, there is an optional 4th recovery phase that can be used as a last resort.

Phase 1: Announcement
The maker initiates the process by signing a 1inch Fusion+ order and broadcasting it to 1inch. This signals their intent to execute a cross-chain swap and sets the process in motion.

The order is distributed to all resolvers, triggering a Dutch auction. Resolvers compete by offering progressively better prices as the auction continues until a resolver locks in the order by initiating an escrow on the source chain.

Phase 2: Deposit
The winning resolver deposits the maker's assets into an escrow contract on the source chain, and then deposits the corresponding assets into an escrow on the destination chain. Both escrows are linked by a secret hash, ensuring that assets can only be unlocked once the swap is completed. A small safety deposit is also assigned to each escrow, incentivizing the resolver to successfuly complete the order.

Phase 3: Withdrawal
Once both escrows are verified by the relayer, the secret is revealed, allowing the resolver to unlock the assets on the destination chain for the maker. The resolver then uses the same secret to retrieve their newly acquired assets on the source chain, finalizing the swap.

Optional phase: Recovery
In the event of a failed swap (e.g., if a party becomes unresponsive), the protocol includes a recovery mechanism. After the timelock expires, any resolver or any participating entity can cancel the swap and return the assets to their original owners. The safety deposit in each escrow is transfered to any resolver who steps in to complete the swap during this phase.

swap flow
The partial fill feature
When an order is 100% filled, a single secret is used to finalize the transaction between two parties. However, when an order is only partially filled by different resolvers, revealing the secret to the public could let others claim the remainder of the order without completing their part.

To solve this, a Merkle tree of secrets is implemented for partial fills, which splits the order into equal parts and generates dedicated secrets for each portion of swap.

For example, if an order is divided into four parts, the first secret is used for the first 25%, the second for 50%, and so on. If a participant fills a part of the order, the next participant uses the corresponding secret based on the current progress to continue filling the order. This ensures that each participant can only fill their portion without exposing the rest of the order.

In the example image below, the 1st secret is used for the initial 0-20% fill, marking the first stage of the order. Secrets 2 and 3 are not used because the order skips directly from 20% to 80%, bypassing the ranges where these secrets would apply. The 4th secret is then used to fill the order from 20% to 80%, covering this larger portion. Finally, the 5th secret is used to complete the final 80-100% of the order, ensuring that the entire order is securely and progressively filled.

DK Overview
This example provides high level functionality to working with the 1inch Fusion+ SDK:

Initialization
import { SDK, NetworkEnum } from "@1inch/cross-chain-sdk";

async function main() {
  const sdk = new SDK({
    url: "https://api.1inch.dev/fusion-plus",
    authKey: "your-auth-key",
  });

  const orders = await sdk.getActiveOrders({ page: 1, limit: 2 });
}

main();
Creation
Constructor arguments params: CrossChainSDKConfigParams

interface HttpProviderConnector {
  get<T>(url: string): Promise<T>;

  post<T>(url: string, data: unknown): Promise<T>;
}

interface BlockchainProviderConnector {
  signTypedData(
    walletAddress: string,
    typedData: EIP712TypedData,
  ): Promise<string>;

  ethCall(contractAddress: string, callData: string): Promise<string>;
}

type CrossChainSDKConfigParams = {
  url: string;
  blockchainProvider?: BlockchainProviderConnector;
  httpProvider?: HttpProviderConnector; // by default we are using axios
};
Example with custom httpProvider

import { api } from "my-api-lib";

class CustomHttpProvider implements HttpProviderConnector {
  get<T>(url: string): Promise<T> {
    return api.get(url);
  }

  post<T>(url: string, data: unknown): Promise<T> {
    return api.post(url, data);
  }
}
Methods
getActiveOrders
Description: used to get the list of active orders Arguments:

[0] PaginationParams
Example

import { SDK, NetworkEnum } from "@1inch/cross-chain-sdk";
const sdk = new SDK({
  url: "https://api.1inch.dev/fusion-plus",
  authKey: "your-auth-key",
});
const orders = await sdk.getActiveOrders({ page: 1, limit: 2 });
getOrdersByMaker
Description used to get orders by maker

Arguments

[0] params: PaginationParams & {address: string}
Example

import { SDK, NetworkEnum } from "@1inch/cross-chain-sdk";
const sdk = new FusionSDK({
  url: "https://api.1inch.dev/fusion-plus",
  authKey: "your-auth-key",
});

const orders = await sdk.getOrdersByMaker({
  page: 1,
  limit: 2,
  address: "0xfa80cd9b3becc0b4403b0f421384724f2810775f",
});
getQuote
Description: Get quote details based on input data

Arguments:

[0] params: QuoteParams
Example:

import { SDK, NetworkEnum, QuoteParams } from "@1inch/cross-chain-sdk";
const sdk = new FusionSDK({
  url: "https://api.1inch.dev/fusion-plus",
  authKey: "your-auth-key",
});

const params = {
  srcChainId: NetworkEnum.ETHEREUM,
  dstChainId: NetworkEnum.GNOSIS,
  srcTokenAddress: "0x6b175474e89094c44da98b954eedeac495271d0f",
  dstTokenAddress: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
  amount: "1000000000000000000000",
  walletAddress: "0x123....",
};

const quote = await sdk.getQuote(params);
createOrder
Description: used to create a cross chain order by given quote

Arguments:

[0] quote: Quote
[1] params: OrderParams
Example:</b<

import {
  getRandomBytes32,
  SDK,
  HashLock,
  PrivateKeyProviderConnector,
  NetworkEnum,
} from "@1inch/cross-chain-sdk";

const makerPrivateKey = "0x123....";
const makerAddress = "0x123....";

const nodeUrl = "....";

const blockchainProvider = new PrivateKeyProviderConnector(
  makerPrivateKey,
  new Web3(nodeUrl),
);

const sdk = new SDK({
  url: "https://api.1inch.dev/fusion-plus",
  authKey: "your-auth-key",
  blockchainProvider,
});

const params = {
  srcChainId: NetworkEnum.ETHEREUM,
  dstChainId: NetworkEnum.GNOSIS,
  srcTokenAddress: "0x6b175474e89094c44da98b954eedeac495271d0f",
  dstTokenAddress: "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
  amount: "1000000000000000000000",
  enableEstimate: true,
  walletAddress: makerAddress,
};

const quote = await sdk.getQuote(params);

const secretsCount = quote.getPreset().secretsCount;

const secrets = Array.from({ length: secretsCount }).map(() =>
  getRandomBytes32(),
);
const secretHashes = secrets.map((x) => HashLock.hashSecret(x));

const hashLock =
  secretsCount === 1
    ? HashLock.forSingleFill(secrets[0])
    : HashLock.forMultipleFills(
        secretHashes.map((secretHash, i) =>
          solidityPackedKeccak256(
            ["uint64", "bytes32"],
            [i, secretHash.toString()],
          ),
        ) as (string & {
          _tag: "MerkleLeaf";
        })[],
      );

sdk
  .createOrder(quote, {
    walletAddress: makerAddress,
    hashLock,
    secretHashes,
    // fee is an optional field
    fee: {
      takingFeeBps: 100, // 1% as we use bps format, 1% is equal to 100bps
      takingFeeReceiver: "0x0000000000000000000000000000000000000000", //  fee receiver address
    },
  })
  .then(console.log);
Types
PaginationParams
type PaginationParams = {
  page?: number; // default is 1
  limit?: number; // default is 2, min is 1, max is 500
};
QuoteParams
type QuoteParams = {
  fromTokenAddress: string;
  toTokenAddress: string;
  amount: string;
  permit?: string; // a permit (EIP-2612) call data, user approval sign
  takingFeeBps?: number; // 100 == 1%
};
OrderParams
enum PresetEnum {
  fast = "fast",
  medium = "medium",
  slow = "slow",
}

type OrderParams = {
  fromTokenAddress: string;
  toTokenAddress: string;
  amount: string;
  walletAddress: string;
  permit?: string; // a permit (EIP-2612) call data, user approval sign
  receiver?: string; // address
  preset?: PresetEnum;
  nonce?: OrderNonce | string | number; // allows to batch cancel orders. by default: not used
  fee?: TakingFeeInfo;
};

export type TakingFeeInfo = {
  takingFeeBps: number; // 100 == 1%
  takingFeeReceiver: string;
};
Previous
When and how to submit a secret
How to submit a secret
Wait for finality lock and escrow creation
After the escrows are created on both the source and destination chains, the finality lock period must expire before the secret is shared.
Use getReadyToAcceptSecretFills(orderHash) to check if the secret can be submitted, meaning both escrows are in place, and finality locks have passed.
    async getReadyToAcceptSecretFills(
        orderHash: string
    ): Promise<ReadyToAcceptSecretFills> {
        return this.api.getReadyToAcceptSecretFills(orderHash)
    }
Check if the order is ready for public actions
Next, call getReadyToExecutePublicActions() to verify if the system is ready to perform public actions, including secret submission. This step ensures that public events such as secret reveals can proceed.
 async getReadyToExecutePublicActions(): Promise<ReadyToExecutePublicActions> {
        return this.api.getReadyToExecutePublicActions()
    }
Verify if a secret has already been published
Use getPublishedSecrets(orderHash) to check which secrets has already been revealed by other resolvers. If a valid secret is already published, further action may not be needed.
    async getPublishedSecrets(
        orderHash: string
    ): Promise<PublishedSecretsResponse> {
        return this.api.getPublishedSecrets(orderHash)
    }
How to Submit a secret
Ensure the secret is ready
The maker must have the secret stored securely and be ready to provide it after finality lock expiration. For example, in the 1inch dApp interface, the secret is stored in the user's browser. To provide the secret, they must keep the browser tab open.
Submit the secret
Use submitSecret(orderHash, secret) to submit the secret for the given order.
Pass the correct orderHash and secret in this function to complete the submission process.
This secret will be used to unlock the escrows and finalize the swap.
    async submitSecret(orderHash: string, secret: string): Promise<void> {
        return this.api.submitSecret(orderHash, secret)
    }
Verify successful submission
After submitting the secret, ensure it has been successfully accepted by using getOrderStatus(orderHash) to check the order status. A successful secret submission will allow resolvers to complete the swap and release funds from both escrowsAuction calculator
This method is used to calculate taker amount and auction rate.

Example
import { AuctionCalculator } from "@1inch/fusion-sdk";

const limitOrderStruct = {
  allowedSender: "0x0000000000000000000000000000000000000000",
  interactions:
    "0x000c004e200000000000000000219ab540356cbb839cbe05303d7705faf486570009",
  maker: "0x00000000219ab540356cbb839cbe05303d7705fa",
  makerAsset: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  makingAmount: "1000000000000000000",
  offsets: "0",
  receiver: "0x0000000000000000000000000000000000000000",
  salt: "45118768841948961586167738353692277076075522015101619148498725069326976558864",
  takerAsset: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  takingAmount: "1420000000",
};

const calculator = AuctionCalculator.fromLimitOrderV3Struct(limitOrderStruct);
// #=> AuctionCalculator instance

const rate = calculator.calcRateBump(1673548209);
// #=> 14285

const auctionTakingAmount = calculator.calcAuctionTakingAmount(
  "1420000000",
  rate,
);
// #=> '1422028470'
static AuctionCalculator.fromLimitOrderV3Struct
This method is used to create an auction instance from a limit order.

Arguments:

LimitOrderV3Struct
Name	Type	Inner Solidity type	Description
salt	string	uint256	Some unique value. It is necessary to be able to create limit orders with the same parameters (so that they have a different hash).
makerAsset	string	address	The address of the asset user wants to sell (address of a token contract).
takerAsset	string	address	The address of the asset user wants to buy (address of a token contract).
maker	string	address	The address of the limit order creator.
receiver	string	address	If it contains a zero address, it means that taker asset will be sent to the address of the creator of the limit order. If a user set any other value, then taker asset will be sent to the specified address.
allowedSender	string	address	If it contains a zero address, it means that a limit order is available for everyone to fill. If a user set any other value, then the limit order will be available for execution only for the specified address (private limit order).
makingAmount	string	uint256	Amount of maker asset.
takingAmount	string	uint256	Amount of taker asset.
offsets	string	uint256	Every 32's bytes represents offset of the n'ths interaction.
interactions	string	bytes	Used to encode Fusion-specific data.
Order interactions suffix structure:

M*(1 + 3 bytes) - auction points coefficients with seconds delays.
N*(4 + 20 bytes) - resolver with corresponding time limit.
4 bytes - public time limit (starting from this point of time, an order can be fullfilled by anyone).
32 bytes - taking fee (optional if flags have \_HAS_TAKING_FEE_FLAG).
1 byte - flags.
Example:

import { AuctionCalculator } from "@1inch/fusion-sdk";

const limitOrderStruct = {
  allowedSender: "0x0000000000000000000000000000000000000000",
  interactions:
    "0x000c004e200000000000000000219ab540356cbb839cbe05303d7705faf486570009",
  maker: "0x00000000219ab540356cbb839cbe05303d7705fa",
  makerAsset: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  makingAmount: "1000000000000000000",
  offsets: "0",
  receiver: "0x0000000000000000000000000000000000000000",
  salt: "45118768841948961586167738353692277076075522015101619148498725069326976558864",
  takerAsset: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  takingAmount: "1420000000",
};

AuctionCalculator.fromLimitOrderV3Struct(limitOrderStruct);
// #=> AuctionCalculator instance
AuctionCalculator.calcRateBump
This method is used to calculate exchange rate at some point of time. To learn more about it, read Fusion swap: Introduction.

Arguments:

time (Unix timestamp)
AuctionCalculator.calcAuctionTakingAmount
This method is used to calculate taker amount.

Arguments:

takingAmount: string
rate: number
AuctionCalculator.fromAuctionData
This method is used to create AuctionCalculator from suffix and salt.

Arguments:

suffix: AuctionSuffix
salt: AuctionSalt
Example:

import {
  AuctionSuffix,
  AuctionSalt,
  AuctionCalculator,
} from "@1inch/fusion-sdk";

const suffix = AuctionSuffix.decode(
  "0x000c004e200000000000000000219ab540356cbb839cbe05303d7705faf486570009",
);
const salt = AuctionSalt.decode(
  "45118768841948961586167738353692277076075522015101619148498725069326976558864",
);
AuctionCalculator.fromAuctionData(suffix, salt);
// #=> AuctionCalculator instance
Previous
Auction salt
This parameters includes:

Auction start time
Duration of an auction
Initial rate bump
Taker fee
Salt (optional parameter to control entropy)
Example 1
import {AuctionSalt} from '@1inch/fusion-sdk'

const salt = new AuctionSalt({
    duration: 180 // in seconds,
    auctionStartTime: 1673548149 // Unix timestamp,
    initialRateBump: 50000 // difference between max and min amount in percents, 10000000 = 100%
    bankFee: '0' // in wei
})

salt.build()
// #=> '45118768841948961586167738353692277076075522015101619148498725069326976549864'
Example 2: Using an optional parameter to control entropy
import {AuctionSalt} from '@1inch/fusion-sdk'

// your random generated string
const saltString = myCustomRandFunction()

const salt = new AuctionSalt({
    duration: 180 // in seconds,
    auctionStartTime: 1673548149 // Unix timestamp,
    initialRateBump: 50000 // 10000000 = 100%
    bankFee: '0' // in wei,
    salt: saltString
})

salt.build()
static AuctionSalt.decode
Arguments:

string
import { AuctionSalt } from "@1inch/fusion-sdk";

const salt = AuctionSalt.decode(
  "45118768841948961586167738353692277076075522015101619148498725069326976549864",
);
// #=> AuctionSalt

Auction suffix
Arguments:

suffix: SettlementSuffixData
type AuctionPoint = {
  delay: number; // point in time of this point relatively to previous point
  coefficient: number; // coefficient rate bump from the end of an auction
};

type AuctionWhitelistItem = {
  address: string;
  allowance: number; // seconds
};

type SettlementSuffixData = {
  points: AuctionPoint[]; // represents auction points with rates and delays
  whitelist: AuctionWhitelistItem[]; // combination of the resolver address and allowance in seconds, which represents when the resolver can start full fill the order
  publicResolvingDeadline?: number; // represents time in seconds when the order started to be public (can be filled by any one)
  takerFeeReceiver?: string; // address of the fee receiver
  takerFeeRatio?: string; // taker ratio, 10000000 = 1%
};
Example:

import { AuctionSuffix } from "@1inch/fusion-sdk";

const suffix = new AuctionSuffix({
  points: [
    {
      coefficient: 20000,
      delay: 12,
    },
  ],
  whitelist: [
    {
      address: "0x00000000219ab540356cbb839cbe05303d7705fa",
      allowance: 0,
    },
  ],
});

suffix.build();
// #=> '000c004e200000000000000000219ab540356cbb839cbe05303d7705faf486570009'
static AuctionSuffix.decode
Arguments:

interactions: string
Example:

import { AuctionSuffix } from "@1inch/fusion-sdk";

const encodedSuffix =
  "000c004e200000000000000000219ab540356cbb839cbe05303d7705fa63c0566a09";

const suffix = AuctionSuffix.decode(encodedSuffix);

suffix.build();
// #=> '000c004e200000000000000000219ab540356cbb839cbe05303d7705fa63c0566a09'

Websocket API
A high-level overview of working with 1inch Fusion+ orders.

Example
import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const wsSdk = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
  authKey: "your-auth-key",
});

wsSdk.order.onOrder((data) => {
  console.log("received order event", data);
});
Creation
Creation with a constructor
import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
  authKey: "your-auth-key",
});
Creation with a custom provider
You can provide a custom provider for WebSocket. By default, 1inch uses ws library.

import { WsProviderConnector, WebSocketApi } from "@1inch/fusion-sdk";

class MyFancyProvider implements WsProviderConnector {
  // ... user implementation
}

const url = "wss://api.1inch.dev/fusion/ws/v2.0/1";
const provider = new MyFancyProvider({ url });

const wsSdk = new WebSocketApi(provider);
Creation with a new static method
import { WebSocketApi, NetworkEnum } from "@1inch/cross-chain-sdk";

const ws = WebSocketApi.new({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});
Creation with lazy initialization
By default, when you create an instance of WebSocketApi, it automatically opens a WebSocket connection, which might be a problem in some cases. To avoid this, you can enable lazy initializations.

import { WebSocketApi, NetworkEnum } from "@1inch/cross-chain-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
  lazyInit: true,
});

ws.init();
Base methods
on
This method is used to subscribe to any event.

Arguments:

[0] event: string
[1] cb: Function
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.on(WebSocketEvent.Error, console.error);

ws.on(WebSocketEvent.Open, function open() {
  ws.send("something");
});

ws.on(WebSocketEvent.Message, function message(data) {
  console.log("received: %s", data);
});
off
*This method is used to unsubscribe from any event.

Arguments:

[0] event: string
[1] сb: Function
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.on(WebSocketEvent.Error, console.error);

ws.on(WebSocketEvent.Open, function open() {
  ws.send("something");
});

function message(data) {
  console.log("received: %s", data);
}

ws.on(WebSocketEvent.Message, message);

ws.off(WebSocketEvent.Message, message);
onOpen
This method is used to subscribe to an open event.

Arguments:

[0] cb: Function
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.onOpen(() => {
  console.log("connection is opened");
});
send
This method is used to send an event to backend.

Arguments:

[0] message: any message which can be serialized with JSON.stringify
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.send("my message");
close
Description: close connection

Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.close();
onMessage
This method is used to subscribe to a message event.

Arguments:

[0] cb: (data: any) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.onMessage((data) => {
  console.log("message received", data);
});
onClose
This method is used to subscribe to a close event.

Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.onClose(() => {
  console.log("connection is closed");
});
onError
This method is used to subscribe to an error event.

Arguments:

[0] cb: (error: any) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.onError((error) => {
  console.log("error is received", error);
});
Order namespace methods
onOrder
This method is used to subscribe to order events.

Arguments:

[0] cb: (data: OrderEventType) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrder((data) => {
  if (data.event === "order_created") {
    // do something
  }
  if (data.event === "order_invalid") {
    // do something
  }
});
onOrderCreated
This method is used to subscribe to the order_created events.

Arguments:

[0] cb: (data: OrderCreatedEvent) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrderCreated((data) => {
  // do something
});
onOrderInvalid
This method is used to subscribe to the order_invalid events.

Arguments:

[0] cb: (data: OrderInvalidEvent) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrderInvalid((data) => {
  // do something
});
onOrderBalanceOrAllowanceChange
This method is used to subscribe to the order_balance_or_allowance_change events.

Arguments:

[0] cb: (data: OrderBalanceOrAllowanceChangeEvent) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrderBalanceOrAllowanceChange((data) => {
  // do something
});
onOrderFilled
This method is used to subscribe to the order_filled events.

Arguments:

[0] cb: (data: OrderFilledEvent) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrderFilled((data) => {
  // do something
});
onOrderFilledPartially
This method is used to subscribe to the order_filled_partially events.

Arguments:

[0] cb: (data: OrderFilledPartiallyEvent) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrderFilledPartially((data) => {
  // do something
});
onOrderCancelled
This method is used to subscribe to the order_cancelled events.

Arguments:

[0] cb: (data: OrderCancelledEvent) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.order.onOrderCancelled((data) => {
  // do something
});
RPC namespace methods
onPong
This method is used to subscribe to ping response.

Arguments:

[0] cb: (data: string) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.rpc.onPong((data) => {
  // do something
});
ping
This method is used to ping healthcheck.

Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.rpc.ping();
getAllowedMethods
This method is used to get the list of allowed methods.

Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.rpc.getAllowedMethods();
onGetAllowedMethods
This method is used to subscribe to get the allowed methods response.

Arguments:

[0] cb: (data: RpcMethod[]) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.rpc.onGetAllowedMethods((data) => {
  // do something
});
getActiveOrders
This method is used to get the list of active orders.

Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.rpc.getActiveOrders();
onGetActiveOrders
This method is used to subscribe to get active orders events.

Arguments:

[0] cb: (data: PaginationOutput\<ActiveOrder\>) => void
Example:

import { WebSocketApi, NetworkEnum } from "@1inch/fusion-sdk";

const ws = new WebSocketApi({
  url: "wss://api.1inch.dev/fusion/ws",
  network: NetworkEnum.ETHEREUM,
});

ws.rpc.onGetActiveOrders((data) => {
  // do something
});
Types
OrderEventType
import { OrderType } from "./types";

type Event<K extends string, T> = { event: K; data: T };

export type OrderEventType =
  | OrderCreatedEvent
  | OrderInvalidEvent
  | OrderBalanceChangeEvent
  | OrderAllowanceChangeEvent
  | OrderFilledEvent
  | OrderFilledPartiallyEvent
  | OrderCancelledEvent
  | OrderSecretSharedEvent;

export enum EventType {
  OrderCreated = "order_created",
  OrderInvalid = "order_invalid",
  OrderBalanceChange = "order_balance_change",
  OrderAllowanceChange = "order_allowance_change",
  OrderFilled = "order_filled",
  OrderFilledPartially = "order_filled_partially",
  OrderCancelled = "order_cancelled",
  OrderSecretShared = "secret_shared",
}

type OrderCreatedEvent = Event<
  "order_created",
  {
    orderHash: string;
    signature: string;
    order: LimitOrderV3Struct;
    deadline: string;
    auctionStartDate: string;
    auctionEndDate: string;
    remainingMakerAmount: string;
  }
>;

export type OrderCreatedEvent = Event<
  EventType.OrderCreated,
  {
    srcChainId: SupportedChain;
    dstChainId: SupportedChain;
    orderHash: string;
    order: LimitOrderV4Struct;
    extension: string;
    signature: string;
    isMakerContract: boolean;
    quoteId: string;
    merkleLeaves: string[];
    secretHashes: string[];
  }
>;

export type OrderBalanceChangeEvent = Event<
  EventType.OrderBalanceChange,
  {
    orderHash: string;
    remainingMakerAmount: string;
    balance: string;
  }
>;

export type OrderAllowanceChangeEvent = Event<
  EventType.OrderAllowanceChange,
  {
    orderHash: string;
    remainingMakerAmount: string;
    allowance: string;
  }
>;

type OrderInvalidEvent = Event<
  EventType.OrderInvalid,
  {
    orderHash: string;
  }
>;

export type OrderCancelledEvent = Event<
  EventType.OrderCancelled,
  {
    orderHash: string;
    remainingMakerAmount: string;
  }
>;

type OrderFilledEvent = Event<EventType.OrderFilled, { orderHash: string }>;

type OrderFilledPartiallyEvent = Event<
  EventType.OrderFilledPartially,
  { orderHash: string; remainingMakerAmount: string }
>;

export type OrderSecretSharedEvent = Event<
  EventType.OrderSecretShared,
  {
    idx: number;
    secret: string;
    srcImmutables: Jsonify<Immutables>;
    dstImmutables: Jsonify<Immutables>;
  }
>;
RpcMethod
export enum RpcMethod {
  GetAllowedMethods = "getAllowedMethods",
  Ping = "ping",
  GetActiveOrders = "getActiveOrders",
  GetSecrets = "getSecrets",
}