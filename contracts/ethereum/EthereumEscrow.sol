// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title EthereumEscrow - HTLC for Fusion+ Cross-Chain Swaps
 * @dev Ethereum equivalent of TronEscrow for dual-chain architecture
 * @notice Deploy one instance per swap order - matches TronEscrow structure
 */
contract EthereumEscrow {
    // Core escrow state (same as TronEscrow)
    address public immutable user;           // Token holder (maker from 1inch order)
    address public immutable beneficiary;    // Token recipient (NOT the off-chain resolver service)
    bytes32 public immutable secretHash;     // SHA-256 hash of secret
    uint256 public immutable timelock;       // Expiration timestamp
    address public immutable token;          // Token contract (0x0 for ETH)
    uint256 public immutable totalAmount;    // Total locked amount
    bytes32 public immutable orderHash;      // 1inch order identifier
    
    // Tracking state (same as TronEscrow)
    uint256 public withdrawnAmount;              // Amount already withdrawn
    mapping(bytes32 => bool) public usedSecrets; // Track used secrets for partial fills
    
    // Events for off-chain resolver monitoring (same as TronEscrow)
    event EscrowCreated(
        address indexed user,
        address indexed beneficiary,
        bytes32 indexed secretHash,
        uint256 timelock,
        address token,
        uint256 amount,
        bytes32 orderHash
    );
    
    event Withdrawn(
        address indexed beneficiary,
        bytes32 secret,
        uint256 amount,
        uint256 totalWithdrawn,
        bytes32 orderHash
    );
    
    event Cancelled(
        address indexed user,
        uint256 refundAmount,
        bytes32 orderHash
    );

    /**
     * @dev Constructor - Deploy one per swap order (same structure as TronEscrow)
     * @param _user Token holder (maker from 1inch order) 
     * @param _beneficiary Token recipient (who gets tokens after secret reveal)
     * @param _secretHash SHA-256 hash from 1inch order
     * @param _timelock Expiration timestamp
     * @param _token Token contract (0x0 for ETH)
     * @param _amount Amount to lock
     * @param _orderHash 1inch order hash for tracking
     * @param _fundingSource How tokens are provided: 0=msg.value, 1=transferFrom user, 2=already sent
     */
    constructor(
        address _user,
        address _beneficiary,
        bytes32 _secretHash,
        uint256 _timelock,
        address _token,
        uint256 _amount,
        bytes32 _orderHash,
        uint8 _fundingSource
    ) payable {
        require(_user != address(0) && _beneficiary != address(0), "Invalid address");
        require(_amount > 0, "Invalid amount");
        require(_timelock > block.timestamp, "Invalid timelock");
        require(_orderHash != bytes32(0), "Invalid order hash");
        require(_secretHash != bytes32(0), "Invalid secret hash");
        require(_fundingSource <= 2, "Invalid funding source");
        
        user = _user;
        beneficiary = _beneficiary;
        secretHash = _secretHash;
        timelock = _timelock;
        token = _token;
        totalAmount = _amount;
        orderHash = _orderHash;
        
        // Handle initial deposit based on funding source (same logic as TronEscrow)
        if (_token == address(0)) {
            // ETH deposit
            if (_fundingSource == 0) {
                // Funded via msg.value
                require(msg.value == _amount, "Incorrect ETH amount");
            } else if (_fundingSource == 2) {
                // Pre-funded - check balance
                require(address(this).balance >= _amount, "Insufficient ETH balance");
            } else {
                revert("Invalid funding source for ETH");
            }
        } else {
            // ERC-20 deposit
            if (_fundingSource == 1) {
                // Transfer from user (requires pre-approval)
                _safeTransferFrom(_token, _user, address(this), _amount);
            } else if (_fundingSource == 2) {
                // Pre-funded - check balance
                require(_getTokenBalance(_token, address(this)) >= _amount, "Insufficient token balance");
            } else {
                revert("Invalid funding source for tokens");
            }
        }
        
        emit EscrowCreated(_user, _beneficiary, _secretHash, _timelock, _token, _amount, _orderHash);
    }

    /**
     * @dev Withdraw tokens using secret (supports partial fills) - same as TronEscrow
     * @param _secret Secret that hashes to secretHash
     * @param _withdrawAmount Amount to withdraw (0 = all remaining)
     */
    function withdraw(bytes32 _secret, uint256 _withdrawAmount) external {
        require(msg.sender == beneficiary, "Only beneficiary can withdraw");
        require(block.timestamp < timelock, "Timelock expired");
        require(sha256(abi.encodePacked(_secret)) == secretHash, "Invalid secret");
        require(!usedSecrets[_secret], "Secret already used");
        
        uint256 remainingAmount = totalAmount - withdrawnAmount;
        require(remainingAmount > 0, "Nothing to withdraw");
        
        // Calculate actual withdrawal amount
        uint256 actualWithdraw = (_withdrawAmount == 0 || _withdrawAmount > remainingAmount) 
            ? remainingAmount 
            : _withdrawAmount;
        
        // Update state first (reentrancy protection)
        usedSecrets[_secret] = true;
        withdrawnAmount += actualWithdraw;
        
        // Transfer tokens
        _safeTransfer(token, beneficiary, actualWithdraw);
        
        emit Withdrawn(beneficiary, _secret, actualWithdraw, withdrawnAmount, orderHash);
    }

    /**
     * @dev Cancel escrow after timelock expires - refund to user (same as TronEscrow)
     */
    function cancel() external {
        require(block.timestamp >= timelock, "Timelock not expired");
        
        uint256 refundAmount = totalAmount - withdrawnAmount;
        require(refundAmount > 0, "Nothing to refund");
        
        // Update state first (reentrancy protection)
        withdrawnAmount = totalAmount;
        
        // Transfer remaining tokens to user
        _safeTransfer(token, user, refundAmount);
        
        emit Cancelled(user, refundAmount, orderHash);
    }
    
    /**
     * @dev Safe token transfer with comprehensive error handling (same as TronEscrow)
     */
    function _safeTransfer(address _token, address _to, uint256 _amount) internal {
        if (_token == address(0)) {
            // Transfer ETH
            (bool success,) = payable(_to).call{value: _amount}("");
            require(success, "ETH transfer failed");
        } else {
            // Transfer ERC-20 with robust error checking
            (bool success, bytes memory data) = _token.call(
                abi.encodeWithSignature("transfer(address,uint256)", _to, _amount)
            );
            
            // Check both call success and return value
            require(success, "Token transfer call failed");
            require(data.length == 0 || abi.decode(data, (bool)), "Token transfer returned false");
        }
    }
    
    /**
     * @dev Safe transferFrom with comprehensive error handling (same as TronEscrow)
     */
    function _safeTransferFrom(address _token, address _from, address _to, uint256 _amount) internal {
        (bool success, bytes memory data) = _token.call(
            abi.encodeWithSignature("transferFrom(address,address,uint256)", _from, _to, _amount)
        );
        
        // Check both call success and return value
        require(success, "TransferFrom call failed");
        require(data.length == 0 || abi.decode(data, (bool)), "TransferFrom returned false");
    }
    
    /**
     * @dev Get token balance with error handling (same as TronEscrow)
     */
    function _getTokenBalance(address _token, address _account) internal view returns (uint256) {
        (bool success, bytes memory data) = _token.staticcall(
            abi.encodeWithSignature("balanceOf(address)", _account)
        );
        require(success, "Balance check failed");
        return abi.decode(data, (uint256));
    }
    
    // View functions for off-chain resolver monitoring (same as TronEscrow)
    
    function getRemainingAmount() external view returns (uint256) {
        return totalAmount - withdrawnAmount;
    }
    
    function isExpired() external view returns (bool) {
        return block.timestamp >= timelock;
    }
    
    function verifySecret(bytes32 _secret) external view returns (bool) {
        return sha256(abi.encodePacked(_secret)) == secretHash;
    }
    
    function isSecretUsed(bytes32 _secret) external view returns (bool) {
        return usedSecrets[_secret];
    }
    
    /**
     * @dev Get complete escrow status for off-chain resolver monitoring (same as TronEscrow)
     */
    function getStatus() external view returns (
        uint256 _totalAmount,
        uint256 _withdrawnAmount,
        uint256 _remainingAmount,
        bool _isExpired,
        uint256 _timeRemaining,
        address _user,
        address _beneficiary,
        bytes32 _orderHash
    ) {
        _totalAmount = totalAmount;
        _withdrawnAmount = withdrawnAmount;
        _remainingAmount = totalAmount - withdrawnAmount;
        _isExpired = block.timestamp >= timelock;
        _timeRemaining = _isExpired ? 0 : timelock - block.timestamp;
        _user = user;
        _beneficiary = beneficiary;
        _orderHash = orderHash;
    }
    
    /**
     * @dev Emergency function to check actual token balance (for debugging) - same as TronEscrow
     */
    function getActualBalance() external view returns (uint256) {
        if (token == address(0)) {
            return address(this).balance;
        } else {
            return _getTokenBalance(token, address(this));
        }
    }
} 