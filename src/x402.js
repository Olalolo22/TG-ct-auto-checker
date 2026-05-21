/**
 * x402 Payment Handler
 * Creates a Solana-compatible payment handler for AceData Cloud APIs.
 * This wraps the @acedatacloud/x402-client with a Node.js Keypair adapter.
 */

import { Keypair, Transaction, VersionedTransaction } from '@solana/web3.js';
import bs58 from 'bs58';
import dotenv from 'dotenv';
dotenv.config();

/**
 * Creates a SolanaWalletAdapter from a Keypair.
 * The x402-client expects an adapter with { publicKey, signTransaction }.
 */
export function createKeypairWalletAdapter(keypair) {
  return {
    publicKey: {
      toBase58: () => keypair.publicKey.toBase58(),
      toString: () => keypair.publicKey.toString(),
      toBytes: () => keypair.publicKey.toBytes(),
    },
    signTransaction: async (transaction) => {
      if (transaction instanceof VersionedTransaction) {
        transaction.sign([keypair]);
      } else {
        transaction.sign(keypair);
      }
      return transaction;
    },
  };
}

/**
 * Creates the x402 payment handler for AceData Cloud.
 * Used instead of a static API key — each API call pays on-chain via USDC.
 */
export async function getX402PaymentHandler() {
  const { createX402PaymentHandler } = await import('@acedatacloud/x402-client');

  const privateKey = process.env.SOLANA_PRIVATE_KEY;
  if (!privateKey || privateKey === 'your_base58_encoded_private_key') {
    throw new Error('SOLANA_PRIVATE_KEY not set — cannot create x402 payment handler');
  }

  const keypair = Keypair.fromSecretKey(bs58.decode(privateKey));
  const walletAdapter = createKeypairWalletAdapter(keypair);

  return createX402PaymentHandler({
    network: 'solana',
    solanaWallet: walletAdapter,
  });
}
