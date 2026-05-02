// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TouristKYCRegistry {
    struct AnchorRecord {
        bytes32 docHash;
        string cid;
        string docType;
        string subjectRef;
        uint256 timestamp;
        address anchoredBy;
    }

    AnchorRecord[] public records;

    event DocumentAnchored(
        uint256 indexed recordId,
        bytes32 indexed docHash,
        string cid,
        string docType,
        string subjectRef,
        address anchoredBy
    );

    function anchorDocument(
        bytes32 docHash,
        string calldata cid,
        string calldata docType,
        string calldata subjectRef
    ) external {
        records.push(
            AnchorRecord({
                docHash: docHash,
                cid: cid,
                docType: docType,
                subjectRef: subjectRef,
                timestamp: block.timestamp,
                anchoredBy: msg.sender
            })
        );

        emit DocumentAnchored(
            records.length - 1,
            docHash,
            cid,
            docType,
            subjectRef,
            msg.sender
        );
    }

    function totalRecords() external view returns (uint256) {
        return records.length;
    }
}
