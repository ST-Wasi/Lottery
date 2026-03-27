import { useState, useEffect } from 'react'
import './App.css'
import { ethers } from "ethers"
import toast, { Toaster } from 'react-hot-toast'
import Lottery from '../components/Lottery'
import ABI from './ABI/SimpleLottery.json'

function App() {
  const [state, setState] = useState({
    provider: null,
    signer: null,
    contract: null,
    account: null
  })

  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(false)

  const connectWallet = async () => {
    setLoading(true)
    try {
      const { ethereum } = window

      if (!ethereum) {
        toast.error("Please install MetaMask!")
        setLoading(false)
        return
      }

      const accounts = await ethereum.request({
        method: "eth_requestAccounts"
      })

      const provider = new ethers.BrowserProvider(ethereum)
      const signer = await provider.getSigner()

      const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"
      console.log('Contract Address:', contractAddress)
      console.log('Account:', accounts[0])

      const contract = new ethers.Contract(
        contractAddress,
        ABI.abi,
        signer
      )

      console.log('Contract loaded successfully!')

      setState({
        provider,
        signer,
        contract,
        account: accounts[0]
      })

      setConnected(true)
      toast.success("Wallet Connected!")

    } catch (error) {
      console.error('Error connecting wallet:', error)
      toast.error("Failed to connect wallet: " + error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          window.location.reload()
        } else {
          setConnected(false)
          setState({
            provider: null,
            signer: null,
            contract: null,
            account: null
          })
        }
      })

      window.ethereum.on('chainChanged', () => {
        window.location.reload()
      })
    }
  }, [])

  return (
    <div className="App">
      <Toaster position="top-right" />

      <header className="app-header">
        <h1>🎰 Blockchain Lottery</h1>
        {!connected ? (
          <button
            onClick={connectWallet}
            disabled={loading}
            className="connect-btn"
          >
            {loading ? '⏳ Connecting...' : '🦊 Connect Wallet'}
          </button>
        ) : (
          <div className="wallet-info">
            <span className="wallet-badge">
              ✅ {state.account?.substring(0, 6)}...{state.account?.substring(38)}
            </span>
          </div>
        )}
      </header>

      <main>
        {connected ? (
          <Lottery state={state} />
        ) : (
          <div className="welcome-screen">
            <h2>Welcome to Blockchain Lottery! 🎉</h2>
            <p>Connect your MetaMask wallet to get started</p>
          </div>
        )}
      </main>

      <footer>
        <p>Built with ❤️ using Solidity & React</p>
      </footer>
    </div>
  )
}

export default App