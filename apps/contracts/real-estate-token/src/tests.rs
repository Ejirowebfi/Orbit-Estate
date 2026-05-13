#![cfg(test)]
use soroban_sdk::{testutils::Address as _, Address, Env, Symbol};
use crate::{RealEstateTokenContract, RealEstateTokenContractClient};

fn setup() -> (Env, RealEstateTokenContractClient<'static>, Address, Symbol) {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register_contract(None, RealEstateTokenContract);
    let client = RealEstateTokenContractClient::new(&env, &contract_id);
    let owner = Address::generate(&env);
    let property_id = Symbol::new(&env, "PROP1");
    (env, client, owner, property_id)
}

#[test]
fn test_initialize_and_balance() {
    let (_, client, owner, property_id) = setup();
    client.initialize(&property_id, &10_000u64, &owner, &false);
    assert_eq!(client.balance(&owner, &property_id), 10_000u64);
}

#[test]
fn test_transfer_no_kyc() {
    let (env, client, owner, property_id) = setup();
    client.initialize(&property_id, &10_000u64, &owner, &false);
    let recipient = Address::generate(&env);
    client.transfer(&owner, &recipient, &property_id, &1_000u64);
    assert_eq!(client.balance(&owner, &property_id), 9_000u64);
    assert_eq!(client.balance(&recipient, &property_id), 1_000u64);
}

#[test]
#[should_panic(expected = "KYC required")]
fn test_transfer_kyc_required_fails_without_approval() {
    let (env, client, owner, property_id) = setup();
    client.initialize(&property_id, &10_000u64, &owner, &true);
    let recipient = Address::generate(&env);
    client.transfer(&owner, &recipient, &property_id, &1_000u64);
}

#[test]
fn test_transfer_kyc_approved() {
    let (env, client, owner, property_id) = setup();
    let admin = owner.clone();
    client.initialize(&property_id, &10_000u64, &owner, &true);
    let recipient = Address::generate(&env);
    client.approve_kyc(&admin, &recipient);
    client.transfer(&owner, &recipient, &property_id, &500u64);
    assert_eq!(client.balance(&recipient, &property_id), 500u64);
}

#[test]
#[should_panic(expected = "insufficient balance")]
fn test_transfer_insufficient_balance() {
    let (env, client, owner, property_id) = setup();
    client.initialize(&property_id, &100u64, &owner, &false);
    let recipient = Address::generate(&env);
    client.transfer(&owner, &recipient, &property_id, &200u64);
}
