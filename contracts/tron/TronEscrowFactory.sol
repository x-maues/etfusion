// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./TronEscrow.sol";

/**
 * @title TronEscrowFactory - Factory for Tron HTLC Escrows
 * @dev Manages deployment and tracking of TronEscrow instances
 * @notice Part of dual-chain Fusion+ extension for Ethereum-Tron swaps
 */
contract TronEscrowFactory {
    // Events
    event EscrowDeployed(
        address indexed escrowAddress,
        address indexed user,
        address indexed beneficiary,
        bytes32 orderHash,
        uint256 amount,
        uint256 deploymentTime
    );
    
    event EscrowWithdrawn(
        address indexed escrowAddress,
        bytes32 orderHash,
        uint256 amount
    );
    
    event EscrowCancelled(
        address indexed escrowAddress,
        bytes32 orderHash,
        uint256 refundAmount
    );
    
    // State tracking
    mapping(bytes32 => address) public escrows; // orderHash => escrow address
    mapping(address => bytes32[]) public userOrders; // user => array of order hashes
    address[] public allEscrows;
    
    // Factory owner for management
    address public immutable factoryOwner;
    
    // Statistics
    uint256 public totalEscrowsDeployed;
    uint256 public totalVolumeLocked;
    
    constructor() {
        factoryOwner = msg.sender;
    }
    
    /**
     * @dev Deploy a new TronEscrow instance
     * @param _user Token holder (maker from 1inch order)
     * @param _beneficiary Token recipient
     * @param _secretHash SHA-256 hash from 1inch order
     * @param _timelock Expiration timestamp
     * @param _token Token contract (0x0 for TRX)
     * @param _amount Amount to lock
     * @param _orderHash 1inch order hash for tracking
     * @param _fundingSource How tokens are provided
     */
    function deployEscrow(
        address _user,
        address _beneficiary,
        bytes32 _secretHash,
        uint256 _timelock,
        address _token,
        uint256 _amount,
        bytes32 _orderHash,
        uint8 _fundingSource
    ) external payable returns (address) {
        require(escrows[_orderHash] == address(0), "Escrow already exists for this order");
        require(_amount > 0, "Amount must be greater than 0");
        require(_timelock > block.timestamp, "Timelock must be in future");
        
        // Deploy new escrow
        TronEscrow escrow = new TronEscrow{value: msg.value}(
            _user,
            _beneficiary,
            _secretHash,
            _timelock,
            _token,
            _amount,
            _orderHash,
            _fundingSource
        );
        
        address escrowAddress = address(escrow);
        
        // Update tracking
        escrows[_orderHash] = escrowAddress;
        userOrders[_user].push(_orderHash);
        allEscrows.push(escrowAddress);
        totalEscrowsDeployed++;
        totalVolumeLocked += _amount;
        
        emit EscrowDeployed(
            escrowAddress,
            _user,
            _beneficiary,
            _orderHash,
            _amount,
            block.timestamp
        );
        
        return escrowAddress;
    }
    
    /**
     * @dev Get escrow address by order hash
     */
    function getEscrow(bytes32 _orderHash) external view returns (address) {
        return escrows[_orderHash];
    }
    
    /**
     * @dev Get all orders for a user
     */
    function getUserOrders(address _user) external view returns (bytes32[] memory) {
        return userOrders[_user];
    }
    
    /**
     * @dev Get total number of deployed escrows
     */
    function getEscrowCount() external view returns (uint256) {
        return allEscrows.length;
    }
    
    /**
     * @dev Get escrow address by index
     */
    function getEscrowByIndex(uint256 _index) external view returns (address) {
        require(_index < allEscrows.length, "Index out of bounds");
        return allEscrows[_index];
    }
    
    /**
     * @dev Get escrow status by order hash
     */
    function getEscrowStatus(bytes32 _orderHash) external view returns (
        address escrowAddress,
        bool exists,
        uint256 totalAmount,
        uint256 withdrawnAmount,
        uint256 remainingAmount,
        bool isExpired,
        uint256 timeRemaining
    ) {
        escrowAddress = escrows[_orderHash];
        exists = escrowAddress != address(0);
        
        if (exists) {
            TronEscrow escrow = TronEscrow(escrowAddress);
            (
                totalAmount,
                withdrawnAmount,
                remainingAmount,
                isExpired,
                timeRemaining,
                ,
                ,
                _
            ) = escrow.getStatus();
        }
    }
    
    /**
     * @dev Get factory statistics
     */
    function getFactoryStats() external view returns (
        uint256 _totalEscrows,
        uint256 _totalVolume,
        uint256 _activeEscrows,
        uint256 _completedEscrows
    ) {
        _totalEscrows = totalEscrowsDeployed;
        _totalVolume = totalVolumeLocked;
        
        // Count active vs completed escrows
        uint256 active = 0;
        uint256 completed = 0;
        
        for (uint256 i = 0; i < allEscrows.length; i++) {
            TronEscrow escrow = TronEscrow(allEscrows[i]);
            (,, uint256 remaining,,) = escrow.getStatus();
            
            if (remaining > 0) {
                active++;
            } else {
                completed++;
            }
        }
        
        _activeEscrows = active;
        _completedEscrows = completed;
    }
    
    /**
     * @dev Emergency function to pause factory (only owner)
     */
    function emergencyPause() external {
        require(msg.sender == factoryOwner, "Only factory owner");
        // Add pause logic if needed
    }
    
    /**
     * @dev Withdraw fees collected by factory (only owner)
     */
    function withdrawFees() external {
        require(msg.sender == factoryOwner, "Only factory owner");
        uint256 balance = address(this).balance;
        if (balance > 0) {
            payable(factoryOwner).transfer(balance);
        }
    }
} 