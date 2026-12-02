//! `fontarium`: runs the server with configuration from the environment.

use server::{AppState, Config, app, db};
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("info,server=debug")),
        )
        .init();

    let config = Config::from_env()?;
    let pool = db::connect(&config.database_path()).await?;
    let listener = tokio::net::TcpListener::bind(config.address).await?;
    tracing::info!(address = %config.address, web = %config.web_dir.display(), "listening");

    axum::serve(listener, app(AppState::new(pool, config)))
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await?;
    Ok(())
}
