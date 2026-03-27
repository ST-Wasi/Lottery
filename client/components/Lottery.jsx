import { ethers } from 'ethers';
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast';

function Lottery({ state }) {
    const [lotteryInfo, setLotteryInfo] = useState({
        isActive: false,
        ticketPrice: "0",
        prizePool: '0',
        playerCount: 0,
        timeRemaining: 0,
        lastWinner: null,
        userTickets: 0,
        hasBought: false
    })

    const [lotteryHistory, setLotteryHistory] = useState([]);
    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(false);

    // Admin Settings
    const [newTicketPrice, setNewTicketPrice] = useState("0.01");
    const [duration, setDuration] = useState("5");

    useEffect(() => {
        if (state.contract) {
            // fething the lottery info
            fetchLotteryInfo()
            // fething the lottery history
            fetchHistory()

            const interval = setInterval(() => {
                fetchLotteryInfo()
            }, 5000)

            return () => clearInterval(interval)
        }
    }, [state.contract])

    const fetchLotteryInfo = async () => {
        const { contract, account } = state;

        console.log('=== fetchLotteryInfo called ===')
        console.log('Contract:', contract)
        console.log('Account:', account)

        if (!contract) {
            console.log('No contract, returning...')
            return;
        }

        try {
            console.log('Calling contract.isLotteryActive()...')
            const isActive = await contract.isLotteryActive();
            console.log('isActive:', isActive)

            console.log('Calling contract.ticketPrice()...')
            const ticketPrice = await contract.ticketPrice();
            console.log('ticketPrice:', ticketPrice.toString())

            console.log('Calling contract.getPrizePool()...')
            const prizePool = await contract.getPrizePool();
            console.log('prizePool:', prizePool.toString())

            console.log('Calling contract.getPlayerCount()...')
            const playerCount = await contract.getPlayerCount();
            console.log('playerCount:', playerCount.toString())

            console.log('Calling contract.getTimeRemaining()...')
            const timeRemaining = await contract.getTimeRemaining();
            console.log('timeRemaining:', timeRemaining.toString())

            console.log('Calling contract.lastWinner()...')
            const lastWinner = await contract.lastWinner();
            console.log('lastWinner:', lastWinner)

            let hasBought = false;
            let userTickets = 0;

            if (account) {
                console.log('Calling contract.hasUserBoughtTicket()...')
                hasBought = await contract.hasUserBoughtTicket(account)
                console.log('hasBought:', hasBought)

                console.log('Calling contract.getUserTicketCount()...')
                userTickets = await contract.getUserTicketCount(account)
                console.log('userTickets:', userTickets.toString())
            }

            const newLotteryInfo = {
                isActive,
                ticketPrice: ethers.formatEther(ticketPrice),
                prizePool: ethers.formatEther(prizePool),
                playerCount: Number(playerCount),
                timeRemaining: Number(timeRemaining),
                lastWinner: lastWinner !== ethers.ZeroAddress ? lastWinner : null,
                hasBought,
                userTickets: Number(userTickets)
            }

            console.log('Setting lottery info:', newLotteryInfo)
            setLotteryInfo(newLotteryInfo)

            if (isActive) {
                console.log('Lottery is active, fetching players...')
                const playerList = await contract.getPlayers();
                console.log('Players:', playerList)
                setPlayers(playerList)
            } else {
                console.log('Lottery not active, clearing players')
                setPlayers([])
            }

            console.log('=== fetchLotteryInfo completed successfully ===')

        } catch (error) {
            console.error('!!! ERROR in fetchLotteryInfo !!!')
            console.error('Error type:', error.name)
            console.error('Error message:', error.message)
            console.error('Full error:', error)
            toast.error("Error fetching lottery info: " + error.message)
        }
    }

    const fetchHistory = async () => {
        const { contract } = state;
        if (!contract) return toast.error("Contract Not Found");

        try {
            const history = await contract.getLotteryHistory();
            setLotteryHistory([...history]);
        } catch (error) {
            toast.error("Error fetching the Lottery History: ", error)
        }
    };

    const startLottery = async () => {
        const { contract } = state;
        if (!contract) return toast.error("Please connect your wallet")

        setLoading(true);
        try {
            const priceInWei = ethers.parseEther(newTicketPrice);
            const transaction = await contract.startLottery(priceInWei, duration);
            await transaction.wait();

            toast.success("Lottery Started!..");
            await fetchLotteryInfo();
        } catch (error) {
            toast.error("Error Starting Lottery: ", error);

        } finally {
            setLoading(false)
        }
    }

    const buyTicket = async () => {
        const { contract } = state;
        if (!contract) return toast.error("Please connect your wallet");

        if (!lotteryInfo.isActive) {
            return toast.error("No Active Lottery...")
        }


        setLoading(true);
        try {
            const transaction = await contract.buyTicket({
                value: ethers.parseEther(lotteryInfo.ticketPrice)
            })
            await transaction.wait();
            toast.success("Ticket Purchased! Good Luck ")
            await fetchLotteryInfo();
        } catch (error) {
            toast.error("Error Buying ticket: ", error);
        } finally {
            setLoading(false)
        }
    }

    const pickWinner = async () => {
        const { contract } = state;
        if (!contract) return toast.error("Please connect your wallet");

        if (lotteryInfo.timeRemaining > 0) {
            return toast.error("Lottery has not ended Yet!...");
        }

        setLoading(true)
        try {
            const transaction = await contract.pickWinner();
            await transaction.wait();

            toast.success("Winner Selected! 🎉");
            await fetchLotteryInfo();
            await fetchHistory();
        } catch (error) {
            toast.error("Error Picking Winner: ", error);
        } finally {
            setLoading(false);
        }
    }

    const formatTime = (seconds) => {
        if (seconds <= 0) return 'Ended';
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes}m ${secs}s`;
    };


    return (
        <div>
            <h1>Blockchain Lottery</h1>
            <h2>Current Lottery</h2>
            {lotteryInfo.isActive ?
                (<div className="active-lottery">
                    <div className="lottery-stats">
                        <div className="stat-card">
                            <h3>💰 Prize Pool</h3>
                            <p className="big-number">{lotteryInfo.prizePool} ETH</p>
                        </div>
                        <div className="stat-card">
                            <h3>🎫 Ticket Price</h3>
                            <p className="big-number">{lotteryInfo.ticketPrice} ETH</p>
                        </div>
                        <div className="stat-card">
                            <h3>👥 Players</h3>
                            <p className="big-number">{lotteryInfo.playerCount}</p>
                        </div>
                        <div className="stat-card">
                            <h3>⏰ Time Left</h3>
                            <p className="big-number">{formatTime(lotteryInfo.timeRemaining)}</p>
                        </div>
                    </div>

                    {lotteryInfo.userTickets > 0 && (
                        <div className="user-tickets">
                            <p>🎫 You have {lotteryInfo.userTickets} ticket(s)</p>
                        </div>
                    )}

                    <div className="lottery-actions">
                        <button
                            onClick={buyTicket}
                            disabled={loading || lotteryInfo.timeRemaining === 0}
                            className="buy-ticket-btn"
                        >
                            {loading ? '⏳ Processing...' : `🎫 Buy Ticket (${lotteryInfo.ticketPrice} ETH)`}
                        </button>

                        {lotteryInfo.timeRemaining === 0 && (
                            <button
                                onClick={pickWinner}
                                disabled={loading}
                                className="pick-winner-btn"
                            >
                                {loading ? '⏳ Processing...' : '🎉 Pick Winner'}
                            </button>
                        )}
                    </div>

                    {/* Players List */}
                    {players.length > 0 && (
                        <div className="players-list">
                            <h3>Current Players ({players.length})</h3>
                            <div className="players-grid">
                                {players.map((player, index) => (
                                    <div key={index} className="player-card">
                                        <span className="ticket-number">#{index + 1}</span>
                                        <span className="player-address">
                                            {player.substring(0, 6)}...{player.substring(38)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>) : (
                    <div className="no-lottery">
                        <p>No active lottery right now</p>
                        {lotteryInfo.lastWinner && (
                            <div className="last-winner">
                                <h3>🏆 Last Winner</h3>
                                <p>{lotteryInfo.lastWinner}</p>
                            </div>
                        )}
                    </div>
                )
            }


            {/* Admin Control  */}
            <div className="admin-section">
                <h2>🔧 Admin Controls</h2>
                <div className="admin-form">
                    <div className="form-group">
                        <label>Ticket Price (ETH):</label>
                        <input
                            type="number"
                            step="0.001"
                            value={newTicketPrice}
                            onChange={(e) => setNewTicketPrice(e.target.value)}
                            placeholder="0.01"
                        />
                    </div>
                    <div className="form-group">
                        <label>Duration (minutes):</label>
                        <input
                            type="number"
                            value={duration}
                            onChange={(e) => setDuration(e.target.value)}
                            placeholder="5"
                        />
                    </div>
                    <button
                        onClick={startLottery}
                        disabled={loading}
                        className="start-lottery-btn"
                    >
                        {loading ? '⏳ Starting...' : '🚀 Start New Lottery'}
                    </button>
                </div>
            </div>

            {/* Lottery History */}
            <div className="lottery-history">
                <h2>📜 Lottery History</h2>
                {lotteryHistory.length === 0 ? (
                    <p>No lottery history yet</p>
                ) : (
                    <div className="history-list">
                        {console.log("Lottery History->:  ", lotteryHistory)}
                        {lotteryHistory.length > 0 && lotteryHistory.slice().reverse().map((round, index) => (
                            <div key={index} className="history-card">
                                <div className="history-header">
                                    <span className="round-id">Round #{Number(round.id)}</span>
                                    <span className="round-date">
                                        {new Date(Number(round.timestamp) * 1000).toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="history-details">
                                    <p><strong>🏆 Winner:</strong> {round.winner.substring(0, 10)}...{round.winner.substring(34)}</p>
                                    <p><strong>💰 Prize:</strong> {ethers.formatEther(round.prizeAmount)} ETH</p>
                                    <p><strong>👥 Players:</strong> {Number(round.totalPlayers)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Lottery
