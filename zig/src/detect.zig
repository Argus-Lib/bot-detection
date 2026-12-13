//! Argus bot detection — Zig port skeleton. See ../../spec/vectors.
const std = @import("std");
pub const Assessment = struct { score: i32, verdict: []const u8 };
pub fn assess(_: []const u8) Assessment { return .{ .score = 0, .verdict = "human" }; }
test "api surface" { try std.testing.expectEqualStrings("human", assess("").verdict); }
