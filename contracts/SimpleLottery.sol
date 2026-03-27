// SPDX-License-Identifier: MIT (Massachusetts Institute of Technology)
pragma solidity ^0.8.28;

contract SimpleLottery {
    address public owner;
    address payable[] public players;
    address public lastWinner;
    uint public lotteryId;
    uint public ticketPrice;
    uint public lotteryEndTime;
    bool public isLotteryActive;

    uint age = 99;

    struct LotteryRound {
        uint id;
        address winner;
        uint prizeAmount;
        uint totalPlayers;
        uint timestamp;
    }

    LotteryRound[] public lotteryHistory;

    // If Lottery Is Started - It Will Be Triggered
    event LotteryStarted(uint lotteryId, uint ticketPrice, uint endTime);

    // Ticket Is Purchased
    event TicketPurchased(
        address indexed player,
        uint lotteryId,
        uint ticketNumber
    );

    // Winner Selected
    event WinnerSelected(
        address indexed winner,
        uint priceAmount,
        uint lotteryId
    );

    constructor() {
        owner = msg.sender;
        ticketPrice = 0.001 ether;
        isLotteryActive = false;
    }

    // We can create middleware so that only owner can do specefic things
    modifier onlyOwner() {
        require(msg.sender == owner, "Only Owner can call this");
        _;
    }

    // Function to Start Lottery
    function startLottery(uint _ticketPrice, uint _durationMinutes) public onlyOwner {
        // It Check --- "If the person calling this function the same address that deployed the contract ?" If not, it reverts (cancel the transaction)
        require(!isLotteryActive, "Lottery Is Already Active");
        if(isLotteryActive){
            revert("Lottery Is Already Active");
        }
        require(_ticketPrice > 0, "Ticket Price must be Greater than 0");
        if(_ticketPrice <= 0){
            revert("Ticket Price must be Greater than 0");
        }

        ticketPrice = _ticketPrice;
        lotteryEndTime = block.timestamp + (_durationMinutes * 1 minutes);
        isLotteryActive = true;
        lotteryId++; // lotteryId = lotteryId + 1

        emit LotteryStarted(lotteryId, ticketPrice, lotteryEndTime);

    }

    function buyTicket() public payable{
        if(!isLotteryActive){
            revert("No Active Lottery");
        }
        require(isLotteryActive, "No Active Lottery");
        if(block.timestamp > lotteryEndTime){
            revert("Lottery has Already Ended");
        }
        if(msg.value != ticketPrice){
            revert("Incorrect Ticket Price");
        }
        players.push(payable(msg.sender));
        emit TicketPurchased(msg.sender,lotteryId, players.length + 1);

    }

    function pickWinner() public {
        if(block.timestamp < lotteryEndTime){
            revert("Lottery Not Ended Yet");
        }
        require(block.timestamp >= lotteryEndTime, "Lottery Not Ended Yet");

        if(players.length <= 1){
            isLotteryActive = false;
            delete players;
            return;
        }

        uint randomIndex = getRandomNumber() % players.length;
        address payable winner = players[randomIndex];

        // Transfer money to Winner
        uint prizeAmount = address(this).balance;

        (bool success, ) = winner.call{value: prizeAmount}("");

        if(!success){
            revert("Transaction Failed");
        }

        lotteryHistory.push(
            LotteryRound({
                id: lotteryId,
                winner: winner,
                prizeAmount: prizeAmount,
                totalPlayers: players.length,
                timestamp: block.timestamp
            })
        );

        lastWinner = winner;
        isLotteryActive = false;

        emit WinnerSelected(winner, prizeAmount, lotteryId);

    }

    function getRandomNumber() private view returns(uint){
        return
            uint256(
                keccak256(
                    (
                        abi.encodePacked(
                            block.timestamp,
                            block.prevrandao,
                            players.length,
                            msg.sender
                        )
                    )
                )
            );
    }

    function getPlayers() public view returns (address payable[] memory){
        return players;
    }

    function getPlayerCount() public view returns (uint){
        return players.length;
    }

    function getPrizePool() public view returns(uint){
        return address(this).balance;
    }

    function getLotteryHistory() public view returns (LotteryRound[] memory){
        return lotteryHistory;
    }

    function getTimeRemaining() public view returns (uint){
        if(!isLotteryActive || block.timestamp >= lotteryEndTime){
            return 0;
        }
        return lotteryEndTime - block.timestamp;
    }

    function hasUserBoughtTicket(address _user) public view returns (bool){
        for(uint i = 0; i < players.length; i++){
            if(players[i] == _user){
                return true;
            }
        }
        return false;
    }

    function getUserTicketCount(address _user) public view returns (uint){
        uint count = 0;
        for(uint i = 0; i < players.length; i++){
            if(players[i] == _user){
                count++;
            }
        }
        return count;
    }
}
