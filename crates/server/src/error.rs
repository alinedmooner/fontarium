//! JSON errors for the API.

use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use serde::Serialize;

/// An API failure, rendered as `{ "error": { "code", "message" } }`.
#[derive(Debug, thiserror::Error)]
pub enum ApiError {
    /// No such route or resource.
    #[error("Not found.")]
    NotFound,
    /// The request was understood but its content is not acceptable.
    #[error("{message}")]
    Unprocessable {
        /// Stable machine-readable code.
        code: &'static str,
        /// Readable explanation.
        message: String,
    },
    /// The request is malformed or out of order.
    #[error("{message}")]
    BadRequest {
        /// Stable machine-readable code.
        code: &'static str,
        /// Readable explanation.
        message: String,
    },
    /// The request needs a signed-in account.
    #[error("{message}")]
    Unauthorized {
        /// Stable machine-readable code.
        code: &'static str,
        /// Readable explanation.
        message: String,
    },
    /// The file was taken down.
    #[error("This font was taken down and cannot be uploaded.")]
    Blocked,
    /// A feature is switched off on this server.
    #[error("{message}")]
    Unavailable {
        /// Stable machine-readable code.
        code: &'static str,
        /// Readable explanation.
        message: String,
    },
    /// The request body is larger than allowed.
    #[error("{0}")]
    TooLarge(String),
    /// Anything unexpected; details go to the log, not the client.
    #[error("Something went wrong on the server.")]
    Internal(#[from] anyhow::Error),
}

/// Wire format of an error.
#[derive(Serialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "../../api/generated/")
)]
pub struct ErrorBody {
    /// Stable machine-readable code.
    pub code: String,
    /// Readable explanation.
    pub message: String,
}

#[derive(Serialize)]
struct Envelope {
    error: ErrorBody,
}

impl ApiError {
    fn parts(&self) -> (StatusCode, &str) {
        match self {
            Self::NotFound => (StatusCode::NOT_FOUND, "not-found"),
            Self::Unprocessable { code, .. } => (StatusCode::UNPROCESSABLE_ENTITY, code),
            Self::BadRequest { code, .. } => (StatusCode::BAD_REQUEST, code),
            Self::Unauthorized { code, .. } => (StatusCode::UNAUTHORIZED, code),
            Self::Blocked => (StatusCode::UNAVAILABLE_FOR_LEGAL_REASONS, "blocked"),
            Self::Unavailable { code, .. } => (StatusCode::SERVICE_UNAVAILABLE, code),
            Self::TooLarge(_) => (StatusCode::PAYLOAD_TOO_LARGE, "too-large"),
            Self::Internal(_) => (StatusCode::INTERNAL_SERVER_ERROR, "internal"),
        }
    }
}

impl From<font_pipeline::PipelineError> for ApiError {
    fn from(error: font_pipeline::PipelineError) -> Self {
        match error {
            font_pipeline::PipelineError::TooLarge { .. } => Self::TooLarge(error.to_string()),
            _ => Self::Unprocessable {
                code: error.code(),
                message: error.to_string(),
            },
        }
    }
}

impl From<crate::licensing::Refusal> for ApiError {
    fn from(refusal: crate::licensing::Refusal) -> Self {
        Self::Unprocessable {
            code: refusal.code(),
            message: refusal.to_string(),
        }
    }
}

impl From<std::io::Error> for ApiError {
    fn from(error: std::io::Error) -> Self {
        Self::Internal(error.into())
    }
}

impl From<sqlx::Error> for ApiError {
    fn from(error: sqlx::Error) -> Self {
        Self::Internal(error.into())
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        if let Self::Internal(error) = &self {
            tracing::error!(error = ?error, "request failed");
        }
        let (status, code) = self.parts();
        let body = Envelope {
            error: ErrorBody {
                code: code.to_owned(),
                message: self.to_string(),
            },
        };
        (status, Json(body)).into_response()
    }
}
