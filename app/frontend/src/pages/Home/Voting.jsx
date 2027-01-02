import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Alert, Badge, Button, Card } from "../../components/ui/index.js";
import { createVoting, getVoting, voteNo, voteYes } from "../../service/api.js";
import Loader from "../../components/Loader/Loader.jsx";
import {formatDate} from "../../utils/formatters.js";

const STATUS_BADGE_VARIANT = {
    active: 'brass',
    passed: 'success',
    expired: 'neutral',
};

function Voting({ currentUser }) {
    const [votingData, setVotingData] = useState(null);
    const [error, setError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const loadVoting = () => {
        setLoading(true);
        setError(null);
        return getVoting()
            .then((data) => {
                setVotingData(data);
            })
            .catch((err) => {
                if (err?.status === 404 || err?.response?.status === 404) {
                    setVotingData(null);
                } else {
                    setError(err?.message || 'Failed to load voting.');
                }
            })
            .finally(() => {
                setLoading(false);
            });
    };

    useEffect(() => {
        void loadVoting();
    }, []);

    const handleCreate = () => {
        setActionError(null);
        setActionLoading(true);
        createVoting()
            .then(() => loadVoting())
            .catch((err) => {
                setActionError(err?.message || 'Failed to start voting.');
            })
            .finally(() => {
                setActionLoading(false);
            });
    };

    const handleVote = (choice) => {
        setActionError(null);
        setActionLoading(true);
        const fn = choice === 'yes' ? voteYes : voteNo;
        fn()
            .then(() => loadVoting())
            .catch((err) => {
                setActionError(err?.message || 'Failed to submit vote.');
            })
            .finally(() => {
                setActionLoading(false);
            });
    };

    const isActive = votingData?.status === 'active';
    const isCandidate =
        votingData &&
        currentUser?.id != null &&
        String(votingData.member) === String(currentUser.id);
    const canStartVoting = currentUser?.rank && currentUser.rank !== 'gold';

    const voteYesCount = votingData?.vote_yes ?? 0;
    const voteNoCount = votingData?.vote_no ?? 0;
    const totalEligible = votingData?.total_members ?? 0;
    const barTotal = Math.max(totalEligible, voteYesCount + voteNoCount, 1);
    const yesPercent = (voteYesCount / barTotal) * 100;
    const noPercent = (voteNoCount / barTotal) * 100;
    const pendingPercent = Math.max(0, 100 - yesPercent - noPercent);
    const pendingCount = Math.max(0, totalEligible - voteYesCount - voteNoCount);

    return (
        <Card title="Rank Voting" className="voting-card">
            {loading ? (
                <Loader />
            ) : error ? (
                <Alert msg={error} type="danger" />
            ) : !votingData ? (
                <div className="voting__empty">
                    <p className="voting__empty-text">No active rank voting right now.</p>
                    {actionError && <Alert msg={actionError} type="danger" />}
                    {canStartVoting && (
                        <div className="voting__create-form">
                            <Button
                                variant="primary"
                                disabled={actionLoading}
                                onClick={handleCreate}
                            >
                                Apply for promotion
                            </Button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="voting__content">
                    {actionError && <Alert msg={actionError} type="danger" />}

                    <div className="voting__header">
                        <div className="voting__candidate">
                            <NavLink to={`/profile/${votingData.member}`} className="voting__candidate-name">
                                {votingData.member_username}
                            </NavLink>
                            <span className="voting__arrow" aria-hidden="true">→</span>
                            <Badge variant={votingData.target_rank} dot>
                                {votingData.target_rank}
                            </Badge>
                        </div>
                        <Badge variant={STATUS_BADGE_VARIANT[votingData.status] || 'neutral'} dot>
                            {votingData.status}
                        </Badge>
                    </div>

                    <div className="voting__stats">
                        <span className="voting__stat">
                            Required: <strong>{votingData.required_votes}</strong> of <strong>{totalEligible}</strong>
                        </span>
                        <span className="voting__stat">
                            Expires: {formatDate(votingData.expires_at)}
                        </span>
                    </div>

                    <div className="voting__progress-wrapper">
                        <div className="voting__progress-bar" role="progressbar" aria-label="Voting progress">
                            <div
                                className="voting__progress-segment voting__progress-segment--yes"
                                style={{ width: `${yesPercent}%` }}
                                title={`Yes: ${voteYesCount}`}
                            />
                            <div
                                className="voting__progress-segment voting__progress-segment--no"
                                style={{ width: `${noPercent}%` }}
                                title={`No: ${voteNoCount}`}
                            />
                            <div
                                className="voting__progress-segment voting__progress-segment--pending"
                                style={{ width: `${pendingPercent}%` }}
                                title={`Not voted: ${pendingCount}`}
                            />
                        </div>
                        <div className="voting__progress-legend">
                            <span className="voting__legend-item">
                                <span className="voting__legend-dot voting__legend-dot--yes" />
                                Yes: {voteYesCount}
                            </span>
                            <span className="voting__legend-item">
                                <span className="voting__legend-dot voting__legend-dot--no" />
                                No: {voteNoCount}
                            </span>
                            <span className="voting__legend-item">
                                <span className="voting__legend-dot voting__legend-dot--pending" />
                                Not voted: {pendingCount}
                            </span>
                        </div>
                    </div>

                    {isActive && !isCandidate && (
                        votingData.voted ? (
                            <div className="voting__voted-banner">
                                You have already voted.
                            </div>
                        ) : (
                            <div className="voting__actions">
                                <Button
                                    variant="primary"
                                    disabled={actionLoading}
                                    onClick={() => handleVote('yes')}
                                >
                                    Vote Yes
                                </Button>
                                <Button
                                    variant="danger"
                                    disabled={actionLoading}
                                    onClick={() => handleVote('no')}
                                >
                                    Vote No
                                </Button>
                            </div>
                        )
                    )}
                </div>
            )}
        </Card>
    );
}

export default Voting;
