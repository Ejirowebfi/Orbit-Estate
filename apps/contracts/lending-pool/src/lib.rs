#![no_std]
mod tests;
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, Symbol};

/// Basis points denominator (10000 = 100%)
const BPS: u64 = 10_000;

#[contracttype]
#[derive(Clone)]
pub struct Pool {
    pub admin: Address,
    pub interest_rate_bps: u64, // e.g. 650 = 6.5%
    pub collateral_ratio_bps: u64, // e.g. 15000 = 150%
    pub is_private: bool,
    pub total_deposits: i128,
    pub total_borrowed: i128,
}

#[contracttype]
#[derive(Clone)]
pub struct Loan {
    pub borrower: Address,
    pub borrowed_amount: i128,
    pub collateral_property: Symbol,
    pub collateral_shares: u64,
    pub collateral_value: i128,
}

#[contracttype]
pub enum DataKey {
    Pool,
    Deposit(Address),
    Loan(Address),
}

#[contract]
pub struct LendingPoolContract;

#[contractimpl]
impl LendingPoolContract {
    pub fn initialize(
        env: Env,
        admin: Address,
        interest_rate_bps: u64,
        collateral_ratio_bps: u64,
        is_private: bool,
    ) {
        admin.require_auth();
        let pool = Pool {
            admin,
            interest_rate_bps,
            collateral_ratio_bps,
            is_private,
            total_deposits: 0,
            total_borrowed: 0,
        };
        env.storage().persistent().set(&DataKey::Pool, &pool);
    }

    pub fn deposit(env: Env, depositor: Address, amount: i128) {
        depositor.require_auth();
        assert!(amount > 0, "amount must be positive");

        let mut pool: Pool = env.storage().persistent().get(&DataKey::Pool).expect("not initialized");
        let current: i128 = env.storage().persistent().get(&DataKey::Deposit(depositor.clone())).unwrap_or(0);

        pool.total_deposits += amount;
        env.storage().persistent().set(&DataKey::Pool, &pool);
        env.storage().persistent().set(&DataKey::Deposit(depositor), &(current + amount));
    }

    pub fn borrow(
        env: Env,
        borrower: Address,
        amount: i128,
        collateral_property: Symbol,
        collateral_shares: u64,
        collateral_value: i128,
    ) {
        borrower.require_auth();
        let pool: Pool = env.storage().persistent().get(&DataKey::Pool).expect("not initialized");

        // Enforce collateral ratio
        let required_collateral = amount * pool.collateral_ratio_bps as i128 / BPS as i128;
        assert!(collateral_value >= required_collateral, "insufficient collateral");
        assert!(pool.total_deposits - pool.total_borrowed >= amount, "insufficient liquidity");

        let loan = Loan {
            borrower: borrower.clone(),
            borrowed_amount: amount,
            collateral_property,
            collateral_shares,
            collateral_value,
        };

        let mut updated_pool = pool;
        updated_pool.total_borrowed += amount;
        env.storage().persistent().set(&DataKey::Pool, &updated_pool);
        env.storage().persistent().set(&DataKey::Loan(borrower), &loan);
    }

    pub fn repay(env: Env, borrower: Address) {
        borrower.require_auth();
        let mut pool: Pool = env.storage().persistent().get(&DataKey::Pool).expect("not initialized");
        let loan: Loan = env.storage().persistent().get(&DataKey::Loan(borrower.clone())).expect("no loan");

        pool.total_borrowed -= loan.borrowed_amount;
        env.storage().persistent().set(&DataKey::Pool, &pool);
        env.storage().persistent().remove(&DataKey::Loan(borrower));
    }

    /// Liquidate an undercollateralized position
    pub fn liquidate(env: Env, liquidator: Address, borrower: Address, current_collateral_value: i128) {
        liquidator.require_auth();
        let pool: Pool = env.storage().persistent().get(&DataKey::Pool).expect("not initialized");
        let loan: Loan = env.storage().persistent().get(&DataKey::Loan(borrower.clone())).expect("no loan");

        let min_collateral = loan.borrowed_amount * pool.collateral_ratio_bps as i128 / BPS as i128;
        assert!(current_collateral_value < min_collateral, "position is healthy");

        let mut updated_pool = pool;
        updated_pool.total_borrowed -= loan.borrowed_amount;
        env.storage().persistent().set(&DataKey::Pool, &updated_pool);
        env.storage().persistent().remove(&DataKey::Loan(borrower));
    }

    pub fn get_loan(env: Env, borrower: Address) -> Option<Loan> {
        env.storage().persistent().get(&DataKey::Loan(borrower))
    }

    pub fn get_pool(env: Env) -> Pool {
        env.storage().persistent().get(&DataKey::Pool).expect("not initialized")
    }
}
