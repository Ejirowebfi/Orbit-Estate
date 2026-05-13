#![cfg(test)]
use soroban_sdk::{testutils::Address as _, Address, Env, Symbol};
use crate::{LendingPoolContract, LendingPoolContractClient};

fn setup() -> (Env, LendingPoolContractClient<'static>, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register_contract(None, LendingPoolContract);
    let client = LendingPoolContractClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    // 6.5% interest, 150% collateral ratio, public pool
    client.initialize(&admin, &650u64, &15_000u64, &false);
    (env, client, admin)
}

#[test]
fn test_deposit() {
    let (env, client, _) = setup();
    let depositor = Address::generate(&env);
    client.deposit(&depositor, &1_000_000i128);
    let pool = client.get_pool();
    assert_eq!(pool.total_deposits, 1_000_000i128);
}

#[test]
fn test_borrow_and_repay() {
    let (env, client, _) = setup();
    let depositor = Address::generate(&env);
    let borrower = Address::generate(&env);
    let prop = Symbol::new(&env, "PROP1");

    client.deposit(&depositor, &1_000_000i128);
    // Borrow 100k with 150k collateral (exactly 1.5x)
    client.borrow(&borrower, &100_000i128, &prop, &1_000u64, &150_000i128);

    let pool = client.get_pool();
    assert_eq!(pool.total_borrowed, 100_000i128);

    let loan = client.get_loan(&borrower).expect("loan should exist");
    assert_eq!(loan.borrowed_amount, 100_000i128);

    client.repay(&borrower);
    let pool_after = client.get_pool();
    assert_eq!(pool_after.total_borrowed, 0i128);
    assert!(client.get_loan(&borrower).is_none());
}

#[test]
#[should_panic(expected = "insufficient collateral")]
fn test_borrow_insufficient_collateral() {
    let (env, client, _) = setup();
    let depositor = Address::generate(&env);
    let borrower = Address::generate(&env);
    let prop = Symbol::new(&env, "PROP1");

    client.deposit(&depositor, &1_000_000i128);
    // Collateral only 1x, need 1.5x
    client.borrow(&borrower, &100_000i128, &prop, &1_000u64, &100_000i128);
}

#[test]
#[should_panic(expected = "insufficient liquidity")]
fn test_borrow_exceeds_liquidity() {
    let (env, client, _) = setup();
    let depositor = Address::generate(&env);
    let borrower = Address::generate(&env);
    let prop = Symbol::new(&env, "PROP1");

    client.deposit(&depositor, &50_000i128);
    client.borrow(&borrower, &100_000i128, &prop, &1_000u64, &200_000i128);
}

#[test]
fn test_liquidate_undercollateralized() {
    let (env, client, _) = setup();
    let depositor = Address::generate(&env);
    let borrower = Address::generate(&env);
    let liquidator = Address::generate(&env);
    let prop = Symbol::new(&env, "PROP1");

    client.deposit(&depositor, &1_000_000i128);
    client.borrow(&borrower, &100_000i128, &prop, &1_000u64, &150_000i128);

    // Collateral drops below 1.5x threshold
    client.liquidate(&liquidator, &borrower, &100_000i128);
    assert!(client.get_loan(&borrower).is_none());
}

#[test]
#[should_panic(expected = "position is healthy")]
fn test_liquidate_healthy_position_fails() {
    let (env, client, _) = setup();
    let depositor = Address::generate(&env);
    let borrower = Address::generate(&env);
    let liquidator = Address::generate(&env);
    let prop = Symbol::new(&env, "PROP1");

    client.deposit(&depositor, &1_000_000i128);
    client.borrow(&borrower, &100_000i128, &prop, &1_000u64, &200_000i128);

    // Still healthy at 200k collateral
    client.liquidate(&liquidator, &borrower, &200_000i128);
}
