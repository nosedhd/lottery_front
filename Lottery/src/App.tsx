import { useEffect, useMemo, useState } from 'react';
import { BrowserProvider } from 'ethers';
import {
  getLotteryContractWithProvider,
  getLotteryContractWithSigner,
  getProvider,
  getSigner,
  shortAddress,
  weiToEth,
} from './lottery';

declare global {
  interface Window {
    ethereum?: unknown;
  }
}

type ContractStats = {
  tokenPrice: string;
  ticketPrice: string;
  nextTicket: string;
  winner: string;
  owner: string;
  contractBalance: string;
  userTokenBalance: string;
  userTickets: string[];
  currentChainId: string;
};

const defaultStats: ContractStats = {
  tokenPrice: '-',
  ticketPrice: '-',
  nextTicket: '-',
  winner: '-',
  owner: '-',
  contractBalance: '-',
  userTokenBalance: '-',
  userTickets: [],
  currentChainId: '-',
};

function App() {
  const [account, setAccount] = useState<string>('');
  const [owner, setOwner] = useState<string>('');
  const [contractAddress, setContractAddress] = useState<string>('');
  const [chainId, setChainId] = useState<string>('');
  const [message, setMessage] = useState<string>('Conecta MetaMask para empezar.');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [buyTokensAmount, setBuyTokensAmount] = useState<string>('1');
  const [returnTokensAmount, setReturnTokensAmount] = useState<string>('1');
  const [buyTicketsQuantity, setBuyTicketsQuantity] = useState<string>('1');
  const [stats, setStats] = useState<ContractStats>(defaultStats);

  const isOwner = useMemo(
    () => Boolean(account && owner && account.toLowerCase() === owner.toLowerCase()),
    [account, owner],
  );

  async function loadStats(provider?: BrowserProvider, activeAccount?: string) {
    const usedProvider = provider ?? (await getProvider());
    const contract = getLotteryContractWithProvider(usedProvider);
    const network = await usedProvider.getNetwork();
    const userAddress = activeAccount ?? account;

    const [tokenPrice, ticketPrice, nextTicket, winner, contractOwner, contractBalance] = await Promise.all([
      contract.tokenPrice(),
      contract.ticketPrice(),
      contract.nextTicket(),
      contract.winner(),
      contract.owner(),
      usedProvider.getBalance(contract.target as string),
    ]);

    let userTokenBalance = '-';
    let userTickets: string[] = [];

    if (userAddress) {
      const [tokenBalance, tickets] = await Promise.all([
        contract.balanceOf(userAddress),
        contract.getUserTickets(userAddress).catch(() => []),
      ]);

      userTokenBalance = weiToEth(tokenBalance);
      userTickets = (tickets as bigint[]).map((ticket) => ticket.toString());
    }

    setOwner(contractOwner);
    setContractAddress(contract.target as string);
    setChainId(network.chainId.toString());
    setStats({
      tokenPrice: weiToEth(tokenPrice),
      ticketPrice: ticketPrice.toString(),
      nextTicket: nextTicket.toString(),
      winner,
      owner: contractOwner,
      contractBalance: weiToEth(contractBalance),
      userTokenBalance,
      userTickets,
      currentChainId: network.chainId.toString(),
    });
  }

  async function connectWallet() {
    try {
      setError('');
      setLoading(true);
      const provider = await getProvider();
      await provider.send('eth_requestAccounts', []);
      const signer = await getSigner();
      const address = await signer.getAddress();
      setAccount(address);
      await loadStats(provider, address);
      setMessage(`Wallet conectada: ${shortAddress(address)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo conectar la wallet.');
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    try {
      setError('');
      setLoading(true);
      const provider = await getProvider();
      const accounts = (await provider.send('eth_accounts', [])) as string[];
      await loadStats(provider, account || accounts[0]);
      setMessage('Datos actualizados.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void (async () => {
      try {
        const provider = await getProvider();
        const accounts = (await provider.send('eth_accounts', [])) as string[];
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          await loadStats(provider, accounts[0]);
        }
      } catch {
        setError('Instala MetaMask para interactuar con la lotería.');
      }
    })();
  }, []);

  async function sendTx(action: () => Promise<unknown>, successMessage: string) {
    try {
      setError('');
      setLoading(true);
      await action();
      const provider = await getProvider();
      const accounts = (await provider.send('eth_accounts', [])) as string[];
      await loadStats(provider, account || accounts[0]);
      setMessage(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La transacción falló.');
    } finally {
      setLoading(false);
    }
  }

  async function buyTokens() {
    const signer = await getSigner();
    const contract = getLotteryContractWithSigner(signer);
    const amount = BigInt(Math.max(Number(buyTokensAmount || '0'), 0));
    const tokenPriceWei = await contract.tokenPrice();
    await contract.buyTokens(amount, { value: amount * tokenPriceWei });
  }

  async function returnTokens() {
    const signer = await getSigner();
    const contract = getLotteryContractWithSigner(signer);
    const amount = BigInt(Math.max(Number(returnTokensAmount || '0'), 0));
    await contract.returnTokens(amount);
  }

  async function buyTickets() {
    const signer = await getSigner();
    const contract = getLotteryContractWithSigner(signer);
    const quantity = BigInt(Math.max(Number(buyTicketsQuantity || '0'), 0));
    await contract.buyTickets(quantity);
  }

  async function generateWinner() {
    const signer = await getSigner();
    const contract = getLotteryContractWithSigner(signer);
    await contract.generateWinner();
  }

  const targetChainLabel = import.meta.env.VITE_CHAIN_ID ? `Red objetivo ${import.meta.env.VITE_CHAIN_ID}` : 'Red no configurada';

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Decentralized Lottery</p>
          <h1>Una lotería virtual simple, conectada a Ethereum.</h1>
          <p className="lead">
            Compra tokens, adquiere tickets y ejecuta el sorteo desde un front limpio pensado para MetaMask.
          </p>
        </div>

        <div className="status-panel">
          <div>
            <span className="status-label">Estado</span>
            <strong>{message}</strong>
          </div>
          <div className="status-grid">
            <div>
              <span>Cuenta</span>
              <strong>{account ? shortAddress(account) : 'Sin conectar'}</strong>
            </div>
            <div>
              <span>Owner</span>
              <strong>{owner ? shortAddress(owner) : '-'}</strong>
            </div>
            <div>
              <span>Contrato</span>
              <strong>{contractAddress ? shortAddress(contractAddress) : '-'}</strong>
            </div>
            <div>
              <span>Red</span>
              <strong>{chainId || '-'}</strong>
            </div>
          </div>
          <div className="action-row">
            <button onClick={connectWallet} disabled={loading}>
              Conectar MetaMask
            </button>
            <button className="secondary" onClick={refresh} disabled={loading}>
              Actualizar
            </button>
          </div>
          <p className="hint">{targetChainLabel}</p>
          {error ? <p className="error-box">{error}</p> : null}
        </div>
      </section>

      <section className="stats-grid">
        <article className="info-card">
          <span>Token price</span>
          <strong>{stats.tokenPrice} ETH</strong>
        </article>
        <article className="info-card">
          <span>Ticket price</span>
          <strong>{stats.ticketPrice} tokens</strong>
        </article>
        <article className="info-card">
          <span>Next ticket</span>
          <strong>{stats.nextTicket}</strong>
        </article>
        <article className="info-card">
          <span>Contract balance</span>
          <strong>{stats.contractBalance} ETH</strong>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <h2>Comprar tokens</h2>
          <p>El contrato cobra el valor de tokenPrice por cada token.</p>
          <div className="field-row">
            <label>
              Cantidad
              <input type="number" min="1" value={buyTokensAmount} onChange={(event) => setBuyTokensAmount(event.target.value)} />
            </label>
          </div>
          <button onClick={() => void sendTx(buyTokens, 'Tokens comprados con éxito.')} disabled={loading || !account}>
            Comprar tokens
          </button>
        </article>

        <article className="panel">
          <h2>Devolver tokens</h2>
          <p>Recibe de vuelta el equivalente en ETH por los tokens devueltos.</p>
          <div className="field-row">
            <label>
              Cantidad
              <input type="number" min="1" value={returnTokensAmount} onChange={(event) => setReturnTokensAmount(event.target.value)} />
            </label>
          </div>
          <button className="secondary" onClick={() => void sendTx(returnTokens, 'Tokens devueltos con éxito.')} disabled={loading || !account}>
            Devolver tokens
          </button>
        </article>

        <article className="panel">
          <h2>Comprar tickets</h2>
          <p>Cada ticket cuesta {stats.ticketPrice} tokens y se registra en tu cuenta.</p>
          <div className="field-row">
            <label>
              Cantidad
              <input type="number" min="1" value={buyTicketsQuantity} onChange={(event) => setBuyTicketsQuantity(event.target.value)} />
            </label>
          </div>
          <button onClick={() => void sendTx(buyTickets, 'Tickets comprados con éxito.')} disabled={loading || !account}>
            Comprar tickets
          </button>
        </article>

        <article className="panel">
          <h2>Generar ganador</h2>
          <p>Solo la cuenta owner puede ejecutar el sorteo y repartir el premio.</p>
          <button className="danger" onClick={() => void sendTx(generateWinner, 'Ganador generado con éxito.')} disabled={loading || !isOwner}>
            Generar winner
          </button>
          <p className="hint">{isOwner ? 'Eres owner del contrato.' : 'Solo visible como acción para owner.'}</p>
        </article>
      </section>

      <section className="bottom-grid">
        <article className="panel">
          <h2>Tu estado</h2>
          <div className="detail-list">
            <div>
              <span>Tokens</span>
              <strong>{stats.userTokenBalance}</strong>
            </div>
            <div>
              <span>Ganador actual</span>
              <strong>{stats.winner ? shortAddress(stats.winner) : '-'}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <h2>Tickets del usuario</h2>
          {stats.userTickets.length > 0 ? (
            <ul className="ticket-list">
              {stats.userTickets.map((ticket) => (
                <li key={ticket}>{ticket}</li>
              ))}
            </ul>
          ) : (
            <p className="hint">Todavía no hay tickets registrados para esta cuenta.</p>
          )}
        </article>
      </section>
    </main>
  );
}

export default App;
