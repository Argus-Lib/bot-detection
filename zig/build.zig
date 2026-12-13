const std = @import("std");
pub fn build(b: *std.Build) void {
    const target = b.standardTargetOptions(.{});
    const optimize = b.standardOptimizeOption(.{});
    const lib = b.addStaticLibrary(.{ .name = "argus_bot", .root_source_file = b.path("src/detect.zig"), .target = target, .optimize = optimize });
    b.installArtifact(lib);
}
