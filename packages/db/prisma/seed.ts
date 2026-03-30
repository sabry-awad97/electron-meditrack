import { createPrismaClient } from "../src/index";
import bcrypt from "bcryptjs";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { join } from "path";

const prisma = createPrismaClient("file:./meditrack.db");

/**
 * Read and parse CSV file
 */
function readCSV<T>(filename: string): T[] {
  const filePath = join(__dirname, "data", filename);
  const content = readFileSync(filePath, "utf-8");
  return parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
}

/**
 * Seed script for development database
 */
async function main() {
  console.log("🌱 Starting database seed...");

  // Seed Categories
  console.log("📦 Seeding categories...");
  const categoriesData = readCSV<{
    name: string;
    icon: string;
    description: string;
    sortOrder: string;
  }>("categories.csv");

  const categories = await Promise.all(
    categoriesData.map((cat) =>
      prisma.category.upsert({
        where: { name: cat.name },
        update: {},
        create: {
          name: cat.name,
          icon: cat.icon,
          description: cat.description,
          isActive: true,
          sortOrder: parseInt(cat.sortOrder),
        },
      }),
    ),
  );
  console.log(`✅ Created ${categories.length} categories`);

  // Seed Units
  console.log("📏 Seeding units...");
  const unitsData = readCSV<{
    name: string;
    abbreviation: string;
    description: string;
  }>("units.csv");

  const units = await Promise.all(
    unitsData.map((unit) =>
      prisma.unit.upsert({
        where: { name: unit.name },
        update: {},
        create: unit,
      }),
    ),
  );
  console.log(`✅ Created ${units.length} units`);

  // Seed Companies
  console.log("🏢 Seeding companies...");
  const companiesData = readCSV<{
    name: string;
    code: string;
    country: string;
    website: string;
    description: string;
  }>("companies.csv");

  const companies = await Promise.all(
    companiesData.map((company) =>
      prisma.company.upsert({
        where: { name: company.name },
        update: {},
        create: {
          name: company.name,
          code: company.code,
          country: company.country,
          website: company.website || null,
          description: company.description,
          isActive: true,
        },
      }),
    ),
  );
  console.log(`✅ Created ${companies.length} companies`);

  // Seed Branches
  console.log("🏢 Seeding branches...");
  const branchesData = readCSV<{
    code: string;
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
    phone: string;
    email: string;
    taxRate: string;
    isHeadquarters: string;
  }>("branches.csv");

  const branches = await Promise.all(
    branchesData.map((branch) =>
      prisma.branch.upsert({
        where: { code: branch.code },
        update: {},
        create: {
          code: branch.code,
          name: branch.name,
          address: branch.address,
          city: branch.city,
          state: branch.state,
          country: branch.country,
          postalCode: branch.postalCode,
          phone: branch.phone,
          email: branch.email,
          taxRate: parseFloat(branch.taxRate),
          isActive: true,
          isHeadquarters: branch.isHeadquarters === "true",
        },
      }),
    ),
  );
  console.log(`✅ Created ${branches.length} branches`);

  // Seed Locations for each branch
  console.log("📍 Seeding locations...");
  const locationTypes = [
    {
      code: "A1",
      name: "Shelf A1",
      type: "SHELF",
      zone: "A",
      description: "Main display shelf - Row A Position 1",
    },
    {
      code: "A2",
      name: "Shelf A2",
      type: "SHELF",
      zone: "A",
      description: "Main display shelf - Row A Position 2",
    },
    {
      code: "FRIDGE-1",
      name: "Refrigerator 1",
      type: "FRIDGE",
      zone: "COLD",
      description:
        "Temperature-controlled storage for refrigerated medications",
    },
    {
      code: "CAB-1",
      name: "Cabinet 1",
      type: "CABINET",
      zone: "SECURE",
      description: "Locked cabinet for controlled substances",
    },
    {
      code: "COUNTER",
      name: "Front Counter",
      type: "COUNTER",
      zone: "FRONT",
      description: "Front counter display area",
    },
    {
      code: "DRAWER-1",
      name: "Back Storage Drawer",
      type: "DRAWER",
      zone: "BACK",
      description: "Back room storage drawer",
    },
  ];

  const locations = [];
  for (const branch of branches) {
    for (const loc of locationTypes) {
      const location = await prisma.location.upsert({
        where: {
          branchId_code: {
            branchId: branch.id,
            code: loc.code,
          },
        },
        update: {},
        create: {
          branchId: branch.id,
          code: loc.code,
          name: loc.name,
          type: loc.type as any,
          zone: loc.zone,
          description: loc.description,
          isActive: true,
        },
      });
      locations.push(location);
    }
  }
  console.log(
    `✅ Created ${locations.length} locations across ${branches.length} branches`,
  );

  // Seed Staff Members
  console.log("👥 Seeding staff members...");
  const staffData = readCSV<{
    employeeId: string;
    firstName: string;
    lastName: string;
    email: string;
    position: string;
    department: string;
    branchCode: string;
    hireDate: string;
  }>("staff.csv");

  const staffMembers = await Promise.all(
    staffData.map((staff) => {
      const branch = branches.find((b) => b.code === staff.branchCode);
      return prisma.staffMember.upsert({
        where: { employeeId: staff.employeeId },
        update: {},
        create: {
          employeeId: staff.employeeId,
          firstName: staff.firstName,
          lastName: staff.lastName,
          email: staff.email,
          position: staff.position,
          department: staff.department,
          branchId: branch?.id,
          hireDate: new Date(staff.hireDate),
          isActive: true,
        },
      });
    }),
  );
  console.log(`✅ Created ${staffMembers.length} staff members`);

  // Seed Customers
  console.log("👤 Seeding customers...");
  const customersData = readCSV<{
    name: string;
    email: string;
    dateOfBirth: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
    notes: string;
    loyaltyPoints: string;
  }>("customers.csv");

  const customers = await Promise.all(
    customersData.map((customer) =>
      prisma.customer.upsert({
        where: { email: customer.email },
        update: {},
        create: {
          name: customer.name,
          email: customer.email,
          dateOfBirth: customer.dateOfBirth
            ? new Date(customer.dateOfBirth)
            : null,
          address: customer.address || null,
          city: customer.city || null,
          state: customer.state || null,
          postalCode: customer.postalCode || null,
          notes: customer.notes || null,
          loyaltyPoints: parseInt(customer.loyaltyPoints),
          isActive: true,
        },
      }),
    ),
  );
  console.log(`✅ Created ${customers.length} customers`);

  // Seed Phone Numbers
  console.log("📞 Seeding phone numbers...");
  const phoneNumbersData = readCSV<{
    entityType: string;
    entityIdentifier: string;
    number: string;
    type: string;
    isPrimary: string;
    isActive: string;
    notes: string;
  }>("phone-numbers.csv");

  const phoneNumbers = [];
  for (const phone of phoneNumbersData) {
    let staffMemberId: string | null = null;
    let customerId: string | null = null;

    if (phone.entityType === "staff") {
      const staff = staffMembers.find(
        (s) => s.employeeId === phone.entityIdentifier,
      );
      staffMemberId = staff?.id || null;
    } else if (phone.entityType === "customer") {
      const customer = customers.find(
        (c) => c.email === phone.entityIdentifier,
      );
      customerId = customer?.id || null;
    }

    if (staffMemberId || customerId) {
      const phoneNumber = await prisma.phoneNumber.create({
        data: {
          number: phone.number,
          type: phone.type as any,
          isPrimary: phone.isPrimary === "true",
          isActive: phone.isActive === "true",
          notes: phone.notes || null,
          staffMemberId,
          customerId,
        },
      });
      phoneNumbers.push(phoneNumber);
    }
  }
  console.log(`✅ Created ${phoneNumbers.length} phone numbers`);

  // Seed Registers
  console.log("🖥️ Seeding registers...");
  const registers = [];
  for (const branch of branches) {
    const reg1 = await prisma.register.upsert({
      where: { code: `${branch.code}-REG-001` },
      update: {},
      create: {
        code: `${branch.code}-REG-001`,
        name: "Main Counter",
        branchId: branch.id,
        isActive: true,
      },
    });
    const reg2 = await prisma.register.upsert({
      where: { code: `${branch.code}-REG-002` },
      update: {},
      create: {
        code: `${branch.code}-REG-002`,
        name: "Express Lane",
        branchId: branch.id,
        isActive: true,
      },
    });
    registers.push(reg1, reg2);
  }
  console.log(
    `✅ Created ${registers.length} registers across ${branches.length} branches`,
  );

  // ============================================================================
  // AUTHENTICATION SEED
  // ============================================================================
  console.log("\n🔐 Seeding authentication data...");

  // Seed Roles
  console.log("👥 Seeding roles...");
  const rolesData = readCSV<{
    name: string;
    displayName: string;
    description: string;
    level: string;
  }>("roles.csv");

  const roles = await Promise.all(
    rolesData.map((role) =>
      prisma.role.upsert({
        where: { name: role.name },
        update: {},
        create: {
          name: role.name,
          displayName: role.displayName,
          description: role.description,
          level: parseInt(role.level),
        },
      }),
    ),
  );
  console.log(`✅ Created ${roles.length} roles`);

  // Seed Permissions
  console.log("🔑 Seeding permissions...");
  const permissionsData = readCSV<{
    name: string;
    resource: string;
    action: string;
    description: string;
  }>("permissions.csv");

  const permissions = await Promise.all(
    permissionsData.map((perm) =>
      prisma.permission.upsert({
        where: {
          resource_action: {
            resource: perm.resource,
            action: perm.action,
          },
        },
        update: {},
        create: perm,
      }),
    ),
  );
  console.log(`✅ Created ${permissions.length} permissions`);

  // Seed Role-Permission Assignments
  console.log("🔗 Seeding role-permission assignments...");
  const rolePermissionsData = readCSV<{
    roleName: string;
    permissionName: string;
  }>("role-permissions.csv");

  for (const rp of rolePermissionsData) {
    const role = roles.find((r) => r.name === rp.roleName);
    const permission = permissions.find((p) => p.name === rp.permissionName);

    if (role && permission) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }
  console.log(
    `✅ Created ${rolePermissionsData.length} role-permission assignments`,
  );

  // Create users with hashed passwords and PINs
  console.log("🔐 Creating users...");
  const usersData = readCSV<{
    username: string;
    employeeId: string;
    role: string;
    pin: string;
  }>("users.csv");

  const defaultPasswordHash = await bcrypt.hash("password123", 12);

  for (const userData of usersData) {
    const staff = staffMembers.find(
      (s) => s.employeeId === userData.employeeId,
    );
    const role = roles.find(
      (r) =>
        r.name ===
        userData.role.charAt(0).toUpperCase() +
          userData.role.slice(1).toLowerCase(),
    );
    const pinHash = await bcrypt.hash(userData.pin, 12);

    if (!staff || !role) {
      console.warn(
        `⚠️  Skipping user ${userData.username} - staff or role not found`,
      );
      continue;
    }

    await prisma.user.upsert({
      where: { username: userData.username },
      update: {
        passwordHash: defaultPasswordHash,
        roleId: role.id,
        pin: pinHash,
      },
      create: {
        username: userData.username,
        passwordHash: defaultPasswordHash,
        pin: pinHash,
        staffId: staff.id,
        roleId: role.id,
        role: userData.role as any,
        isActive: true,
      },
    });
  }

  console.log(`✅ Created ${usersData.length} users`);
  console.log("\n📝 Development Credentials:");
  for (const userData of usersData) {
    const staff = staffMembers.find(
      (s) => s.employeeId === userData.employeeId,
    );
    const displayName = staff
      ? `${staff.firstName} ${staff.lastName}`
      : userData.username;
    console.log(
      `   ${userData.role.padEnd(11)}: username: ${userData.username.padEnd(15)} password: password123  PIN: ${userData.pin}`,
    );
  }

  console.log("\n🎉 Database seed completed successfully!");
  console.log("\n📊 Summary:");
  console.log(`   - ${categories.length} categories`);
  console.log(`   - ${units.length} units`);
  console.log(`   - ${companies.length} companies`);
  console.log(`   - ${branches.length} branches`);
  console.log(`   - ${locations.length} locations`);
  console.log(`   - ${staffMembers.length} staff members`);
  console.log(`   - ${customers.length} customers`);
  console.log(`   - ${phoneNumbers.length} phone numbers`);
  console.log(`   - ${registers.length} registers`);
  console.log(`   - ${roles.length} roles`);
  console.log(`   - ${permissions.length} permissions`);
  console.log(`   - ${rolePermissionsData.length} role-permission assignments`);
  console.log(`   - ${usersData.length} users`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
