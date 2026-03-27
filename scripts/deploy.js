const hre = require("hardhat");

async function main() {
  console.log("Deployment Started!");

  const SimpleLottery = await hre.ethers.getContractFactory("SimpleLottery");
  console.log("SimpleLottery Contract Created... ", SimpleLottery);

  const lottery = await SimpleLottery.deploy(); // Here we are deploying the contract

  await lottery.waitForDeployment(); // waiting until deployment finish

  const contractAddress = await lottery.getAddress();
  console.log("Contract Deployed: ", contractAddress);

  // Get Deployer Info
  const [deployer] = await hre.ethers.getSigners();
  const deployerAddress = await deployer.getAddress();
  const deployerBalance = await hre.ethers.provider.getBalance(deployerAddress);

  console.log("Deployer Address --->", deployerAddress);
  console.log("✌️deployerBalance Beofre Format --->", deployerBalance);
  console.log(
    "Balance: --->",
    hre.ethers.formatEther(deployerBalance),
    "ETH\n",
  );
}

// Error handling
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed!");
    console.error(error);
    process.exit(1);
  });
