//! Placeholder crate.
//!
//! It gives `cargo fmt`, `cargo clippy` and `cargo test` something to run on
//! while the workspace holds no real code. Delete it in the commit that adds
//! the first real crate.
#![no_std]

/// Returns the sum of `left` and `right`.
#[must_use]
pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::add;

    #[test]
    fn add_returns_the_sum_of_its_arguments() {
        assert_eq!(add(2, 3), 5);
    }
}
