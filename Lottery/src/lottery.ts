import { Contract, BrowserProvider, JsonRpcSigner, formatEther, isAddress, parseUnits } from 'ethers';
import type { Eip1193Provider } from 'ethers';

export const LOTTERY_ABI = [
  'function tokenPrice() view returns (uint256)',
  'function ticketPrice() view returns (uint256)',
  'function nextTicket() view returns (uint256)',
  'function winner() view returns (address)',
  'function owner() view returns (address)',
  'function contractBalance() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function buyTokens(uint256 amount) payable',
  'function returnTokens(uint256 amount)',
  'function buyTickets(uint256 quantity)',
  'function getUserTickets(address userAddress) view returns (uint256[])',
  'function generateWinner()',
] as const;

export function getLotteryAddress(): string {
  const address = import.meta.env.VITE_LOTTERY_ADDRESS?.trim();

  if (!address || !isAddress(address)) {
    throw new Error('Configura VITE_LOTTERY_ADDRESS con la address del contrato desplegado.');
  }

  return address;
}

export async function getProvider(): Promise<BrowserProvider> {
  const ethereum = window.ethereum as Eip1193Provider | undefined;

  if (!ethereum) {
    throw new Error('MetaMask no está disponible en este navegador.');
  }

  return new BrowserProvider(ethereum);
}

export async function getSigner(): Promise<JsonRpcSigner> {
  const provider = await getProvider();
  return provider.getSigner();
}

export function getLotteryContractWithSigner(signer: JsonRpcSigner) {
  return new Contract(getLotteryAddress(), LOTTERY_ABI, signer);
}

export function getLotteryContractWithProvider(provider: BrowserProvider) {
  return new Contract(getLotteryAddress(), LOTTERY_ABI, provider);
}

export function weiToEth(value: bigint) {
  return formatEther(value);
}

export function ethToWei(value: string) {
  return parseUnits(value || '0', 18);
}

export function shortAddress(address: string) {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
