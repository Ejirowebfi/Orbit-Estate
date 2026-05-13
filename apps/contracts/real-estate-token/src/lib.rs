#![no_std]
mod tests;
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Symbol};

#[contracttype]
#[derive(Clone)]
pub struct PropertyToken {
    pub property_id: Symbol,
    pub total_shares: u64,
    pub owner: Address,
    pub kyc_required: bool,
}

#[contracttype]
pub enum DataKey {
    Token(Symbol),
    Balance(Address, Symbol),
    KycApproved(Address),
}

#[contract]
pub struct RealEstateTokenContract;

#[contractimpl]
impl RealEstateTokenContract {
    /// Initialize a new property token
    pub fn initialize(
        env: Env,
        property_id: Symbol,
        total_shares: u64,
        owner: Address,
        kyc_required: bool,
    ) {
        owner.require_auth();
        let token = PropertyToken {
            property_id: property_id.clone(),
            total_shares,
            owner: owner.clone(),
            kyc_required,
        };
        env.storage().persistent().set(&DataKey::Token(property_id.clone()), &token);
        env.storage()
            .persistent()
            .set(&DataKey::Balance(owner, property_id), &total_shares);
    }

    /// Transfer shares between addresses
    pub fn transfer(
        env: Env,
        from: Address,
        to: Address,
        property_id: Symbol,
        amount: u64,
    ) {
        from.require_auth();
        let token: PropertyToken = env
            .storage()
            .persistent()
            .get(&DataKey::Token(property_id.clone()))
            .expect("property not found");

        if token.kyc_required {
            let approved: bool = env
                .storage()
                .persistent()
                .get(&DataKey::KycApproved(to.clone()))
                .unwrap_or(false);
            assert!(approved, "KYC required");
        }

        let from_balance: u64 = env
            .storage()
            .persistent()
            .get(&DataKey::Balance(from.clone(), property_id.clone()))
            .unwrap_or(0);
        assert!(from_balance >= amount, "insufficient balance");

        let to_balance: u64 = env
            .storage()
            .persistent()
            .get(&DataKey::Balance(to.clone(), property_id.clone()))
            .unwrap_or(0);

        env.storage()
            .persistent()
            .set(&DataKey::Balance(from, property_id.clone()), &(from_balance - amount));
        env.storage()
            .persistent()
            .set(&DataKey::Balance(to, property_id), &(to_balance + amount));
    }

    /// Approve KYC for an address
    pub fn approve_kyc(env: Env, admin: Address, user: Address) {
        admin.require_auth();
        env.storage().persistent().set(&DataKey::KycApproved(user), &true);
    }

    /// Get share balance for an address
    pub fn balance(env: Env, owner: Address, property_id: Symbol) -> u64 {
        env.storage()
            .persistent()
            .get(&DataKey::Balance(owner, property_id))
            .unwrap_or(0)
    }
}
